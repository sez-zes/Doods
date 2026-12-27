// The Windows app around the engine (../src, run by Node.js). It shows the control page in a window
// and keeps an icon by the clock. Closing the window frees its memory; the engine and OBS carry on.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs::{self, File};
use std::io::{BufRead, BufReader};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::webview::NewWindowResponse;
use tauri::{AppHandle, Manager, RunEvent, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::{DialogExt, MessageDialogKind};
use tauri_plugin_opener::OpenerExt;

const PAGE: &str = "http://localhost:4747/";
/// The engine's exit code when something else already uses its port.
const PORT_TAKEN: i32 = 3;

/// The engine stops when this pipe closes, so it can never outlive the app, even after a crash.
#[derive(Default)]
struct Engine {
    lifeline: Mutex<Option<ChildStdin>>,
    ready: Mutex<bool>,
}

fn show(app: &AppHandle) {
    if !*app.state::<Engine>().ready.lock().unwrap() {
        return; // the window opens by itself once the engine is up
    }
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        return;
    }
    let links = app.clone();
    let page = PAGE.parse().expect("a valid address");
    let built = WebviewWindowBuilder::new(app, "main", WebviewUrl::External(page))
        .title("Doods")
        .inner_size(1120.0, 860.0)
        .min_inner_size(480.0, 480.0)
        .center()
        .on_navigation(|url| url.as_str().starts_with(PAGE))
        .on_new_window(move |url, _| {
            // Discord's pages open in the normal browser, where people are already signed in.
            if url.scheme() == "https" {
                let _ = links.opener().open_url(url.as_str(), None::<&str>);
            }
            NewWindowResponse::Deny
        })
        .build();
    if let Err(e) = built {
        fail(app, &format!("The Doods window could not open: {e}"));
    }
}

/// Must not be called on the main thread's way into the event loop: it waits for the person to press OK.
fn fail(app: &AppHandle, text: &str) {
    let done = app.clone();
    app.dialog()
        .message(text)
        .title("Doods")
        .kind(MessageDialogKind::Error)
        .show(move |_| done.exit(1));
}

fn start_engine(app: &AppHandle) -> Result<Child, Box<dyn std::error::Error>> {
    // Node.js can't run from the \\?\ form of a Windows path.
    let folder = dunce::simplified(&app.path().resource_dir()?).join("engine");
    let data = app.path().app_data_dir()?;
    fs::create_dir_all(&data)?;
    let mut command = Command::new(folder.join(if cfg!(windows) { "node.exe" } else { "node" }));
    command
        .arg(folder.join("src").join("main.js"))
        .current_dir(&folder)
        .env("DOODS_APP", "1")
        .env("DOODS_DATA", &data)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(File::create(data.join("errors.txt"))?);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    Ok(command.spawn()?)
}

/// Start the engine, open the window when it is ready, and start it again if it ever stops.
fn look_after_engine(app: AppHandle) {
    loop {
        let started = Instant::now();
        let mut child = match start_engine(&app) {
            Ok(child) => child,
            Err(e) => return fail(&app, &format!("Doods could not start: {e}")),
        };
        *app.state::<Engine>().lifeline.lock().unwrap() = child.stdin.take();
        for line in BufReader::new(child.stdout.take().expect("a pipe")).lines().map_while(Result::ok) {
            if line == "ready" {
                let first = !std::mem::replace(&mut *app.state::<Engine>().ready.lock().unwrap(), true);
                if first {
                    let handle = app.clone();
                    let _ = app.run_on_main_thread(move || show(&handle));
                }
            }
        }
        let code = child.wait().ok().and_then(|status| status.code());
        if code == Some(PORT_TAKEN) {
            return fail(&app, "The older Doods is still running. Close its black window, then open Doods again.\n\nIf there is no black window, another program is using port 4747.");
        }
        if started.elapsed() < Duration::from_secs(20) {
            let data = app.path().app_data_dir().unwrap_or_default();
            return fail(&app, &format!("Doods stopped unexpectedly. The details are in {}", data.join("errors.txt").display()));
        }
        thread::sleep(Duration::from_secs(1));
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| show(app)))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(Engine::default())
        .setup(|app| {
            let open = MenuItem::with_id(app, "open", "Open Doods", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit Doods", true, None::<&str>)?;
            TrayIconBuilder::with_id("doods")
                .icon(app.default_window_icon().expect("an icon").clone())
                .tooltip("Doods")
                .menu(&Menu::with_items(app, &[&open, &quit])?)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => show(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                        show(tray.app_handle());
                    }
                })
                .build(app)?;
            let handle = app.handle().clone();
            thread::spawn(move || look_after_engine(handle));
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Doods could not start")
        .run(|app, event| match event {
            // No exit code means the last window was closed. Keep running by the clock.
            RunEvent::ExitRequested { code: None, api, .. } => api.prevent_exit(),
            RunEvent::Exit => drop(app.state::<Engine>().lifeline.lock().unwrap().take()),
            _ => {}
        });
}
