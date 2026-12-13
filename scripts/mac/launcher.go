// Native Apple Silicon entry point for the bundled TAKI 3.0.1 localhost service.
package main

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
)

const name = "TAKI App Intelligence 3.0.1.app"

func alert(text string) {
	script := "on run argv\ndisplay alert \"TAKI App Intelligence 3.0.1\" message (item 1 of argv) buttons {\"Đóng\"} default button 1\nend run"
	_ = exec.Command("/usr/bin/osascript", "-e", script, text).Run()
}

func install(source string, home string) (string, error) {
	applications := filepath.Join(home, "Applications")
	target := filepath.Join(applications, name)
	if filepath.Dir(source) == "/Applications" || filepath.Dir(source) == applications {
		return source, nil
	}
	if _, err := os.Lstat(target); err == nil {
		// Never overwrite an existing installation or execute an unrelated copy.
		return source, nil
	} else if !errors.Is(err, os.ErrNotExist) {
		return "", err
	}
	if err := os.MkdirAll(applications, 0755); err != nil {
		return "", err
	}
	stage, err := os.MkdirTemp(applications, ".TAKI-3.0-")
	if err != nil {
		return "", err
	}
	defer os.RemoveAll(stage)
	temp := filepath.Join(stage, name)
	if err := exec.Command("/usr/bin/ditto", source, temp).Run(); err != nil {
		return "", err
	}
	if err := os.Rename(temp, target); err != nil {
		return "", err
	}
	return target, nil
}

func launch() error {
	executable, err := os.Executable()
	if err != nil {
		return err
	}
	source := filepath.Dir(filepath.Dir(filepath.Dir(executable)))
	home, err := os.UserHomeDir()
	if err != nil {
		return err
	}
	data := filepath.Join(home, "Library", "Application Support", "TAKI App Intelligence", "3.0")
	if err := os.MkdirAll(data, 0700); err != nil {
		return err
	}
	log, err := os.OpenFile(filepath.Join(data, "localhost.log"), os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0600)
	if err != nil {
		return err
	}
	defer log.Close()
	bundle, err := install(source, home)
	if err != nil {
		fmt.Fprintln(log, "install:", err)
		alert("Chưa thể sao chép vào thư mục Ứng dụng cá nhân. TAKI sẽ chạy ngay tại thư mục hiện tại.")
		bundle = source
	}
	resources := filepath.Join(bundle, "Contents", "Resources")
	node := filepath.Join(resources, "runtime", "node")
	entry := filepath.Join(resources, "service", "scripts", "desktop.mjs")
	child := exec.Command(node, entry, data)
	child.Dir = data
	child.Stdout, child.Stderr = log, log
	child.SysProcAttr = &syscall.SysProcAttr{Setsid: true}
	if err := child.Start(); err != nil {
		return err
	}
	return child.Process.Release()
}

func main() {
	if err := launch(); err != nil {
		alert("Không thể mở máy chủ cục bộ. " + err.Error())
		os.Exit(1)
	}
}
