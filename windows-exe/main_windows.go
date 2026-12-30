//go:build windows

package main

import (
	_ "embed"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

const (
	appName        = "AI Team Meeting Room"
	appURL         = "https://rajeshkum99.github.io/ai-team-meeting-room/"
	installFolder  = "AITeamMeetingRoom"
	installedExe   = "AI-Team-Meeting-Room.exe"
	installedIcon  = "app.ico"
	shortcutName   = "AI Team Meeting Room.lnk"
	uninstallName  = "Uninstall AI Team Meeting Room.lnk"
	mbOK           = 0x00000000
	mbIconInfo     = 0x00000040
	mbYesNo        = 0x00000004
	mbIconQuestion = 0x00000020
	idYes          = 6
)

//go:embed icon.ico
var appIconBytes []byte

var (
	user32      = syscall.NewLazyDLL("user32.dll")
	messageBoxW = user32.NewProc("MessageBoxW")
)

func showMessage(title, text string, flags uint32) int {
	tPtr, _ := syscall.UTF16PtrFromString(title)
	mPtr, _ := syscall.UTF16PtrFromString(text)
	ret, _, _ := messageBoxW.Call(
		0,
		uintptr(unsafe.Pointer(mPtr)),
		uintptr(unsafe.Pointer(tPtr)),
		uintptr(flags),
	)
	return int(ret)
}

func escapePS(s string) string {
	return strings.ReplaceAll(s, "'", "''")
}

func runPowerShellHidden(script string) error {
	cmd := exec.Command("powershell.exe", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", script)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	return cmd.Run()
}

func createShortcut(lnkPath, targetPath, args, iconPath, desc string) error {
	ps := fmt.Sprintf(
		`$ws = New-Object -ComObject WScript.Shell; `+
			`$s = $ws.CreateShortcut('%s'); `+
			`$s.TargetPath = '%s'; `+
			`$s.Arguments = '%s'; `+
			`$s.IconLocation = '%s'; `+
			`$s.Description = '%s'; `+
			`$s.WorkingDirectory = '%s'; `+
			`$s.Save()`,
		escapePS(lnkPath),
		escapePS(targetPath),
		escapePS(args),
		escapePS(iconPath),
		escapePS(desc),
		escapePS(filepath.Dir(targetPath)),
	)
	return runPowerShellHidden(ps)
}

func getInstallDir() string {
	localAppData := os.Getenv("LOCALAPPDATA")
	if localAppData == "" {
		home, _ := os.UserHomeDir()
		localAppData = filepath.Join(home, "AppData", "Local")
	}
	return filepath.Join(localAppData, installFolder)
}

func copyFile(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()

	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer out.Close()

	if _, err := io.Copy(out, in); err != nil {
		return err
	}
	return out.Close()
}

func findChromiumBrowser() string {
	pf := os.Getenv("ProgramFiles")
	pf86 := os.Getenv("ProgramFiles(x86)")
	localAppData := os.Getenv("LOCALAPPDATA")

	candidates := []string{
		filepath.Join(pf86, "Microsoft", "Edge", "Application", "msedge.exe"),
		filepath.Join(pf, "Microsoft", "Edge", "Application", "msedge.exe"),
		filepath.Join(pf, "Google", "Chrome", "Application", "chrome.exe"),
		filepath.Join(pf86, "Google", "Chrome", "Application", "chrome.exe"),
		filepath.Join(localAppData, "Google", "Chrome", "Application", "chrome.exe"),
	}

	for _, c := range candidates {
		if c != "" {
			if st, err := os.Stat(c); err == nil && !st.IsDir() {
				return c
			}
		}
	}
	return ""
}

func launchMeetingRoom() {
	installDir := getInstallDir()
	profileDir := filepath.Join(installDir, "profile")
	_ = os.MkdirAll(profileDir, 0o755)

	if browser := findChromiumBrowser(); browser != "" {
		args := []string{
			"--app=" + appURL,
			"--window-size=450,860",
			"--user-data-dir=" + profileDir,
			"--no-first-run",
			"--no-default-browser-check",
		}
		cmd := exec.Command(browser, args...)
		cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
		if err := cmd.Start(); err == nil {
			return
		}
	}

	// Fallback: open in default Windows browser
	cmd := exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", appURL)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	_ = cmd.Start()
}

func installApp(selfExe string) error {
	installDir := getInstallDir()
	if err := os.MkdirAll(installDir, 0o755); err != nil {
		return err
	}

	targetExe := filepath.Join(installDir, installedExe)
	targetIcon := filepath.Join(installDir, installedIcon)

	if err := copyFile(selfExe, targetExe); err != nil {
		return err
	}
	if err := os.WriteFile(targetIcon, appIconBytes, 0o644); err != nil {
		return err
	}

	home, _ := os.UserHomeDir()
	desktopLnk := filepath.Join(home, "Desktop", shortcutName)
	appData := os.Getenv("APPDATA")
	startMenuDir := filepath.Join(appData, "Microsoft", "Windows", "Start Menu", "Programs", appName)
	_ = os.MkdirAll(startMenuDir, 0o755)
	startLnk := filepath.Join(startMenuDir, shortcutName)
	uninstallLnk := filepath.Join(startMenuDir, uninstallName)

	_ = createShortcut(desktopLnk, targetExe, "", targetIcon, "Launch AI Team Meeting Room")
	_ = createShortcut(startLnk, targetExe, "", targetIcon, "Launch AI Team Meeting Room")
	_ = createShortcut(uninstallLnk, targetExe, "--uninstall", targetIcon, "Uninstall AI Team Meeting Room")

	return nil
}

func uninstallApp() {
	if showMessage(
		"Uninstall "+appName,
		"Remove AI Team Meeting Room and its shortcuts from this PC?",
		mbYesNo|mbIconQuestion,
	) != idYes {
		return
	}

	home, _ := os.UserHomeDir()
	appData := os.Getenv("APPDATA")
	_ = os.Remove(filepath.Join(home, "Desktop", shortcutName))
	_ = os.RemoveAll(filepath.Join(appData, "Microsoft", "Windows", "Start Menu", "Programs", appName))

	installDir := getInstallDir()
	// Delete install directory after process exits
	cmd := exec.Command("cmd.exe", "/C", fmt.Sprintf(`ping 127.0.0.1 -n 3 > nul & rmdir /s /q "%s"`, installDir))
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	_ = cmd.Start()

	showMessage(appName, "AI Team Meeting Room has been uninstalled.", mbOK|mbIconInfo)
}

func main() {
	for _, arg := range os.Args[1:] {
		if strings.EqualFold(arg, "--uninstall") {
			uninstallApp()
			return
		}
	}

	selfExe, err := os.Executable()
	if err != nil {
		launchMeetingRoom()
		return
	}
	selfExeAbs, _ := filepath.Abs(selfExe)
	targetExeAbs, _ := filepath.Abs(filepath.Join(getInstallDir(), installedExe))

	// If run from Downloads / Setup EXE, install cleanly with shortcuts then launch
	if !strings.EqualFold(selfExeAbs, targetExeAbs) {
		if err := installApp(selfExeAbs); err == nil {
			showMessage(
				appName+" Installed",
				"AI Team Meeting Room is now installed!\n\n"+
					"Shortcuts were added to your Desktop and Start Menu.\n"+
					"Allow Camera and Microphone when prompted for live video & voice chat.",
				mbOK|mbIconInfo,
			)
		}
	}

	launchMeetingRoom()
}
