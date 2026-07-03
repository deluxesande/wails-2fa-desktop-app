package main

import (
	"embed"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	// Create an instance of the app structure
	app := NewApp()

	// Create application with options
	err := wails.Run(&options.App{
		Title:  "mfclient",
		Width:  500,
		Height: 700,
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		BackgroundColour: &options.RGBA{R: 0, G: 0, B: 0, A: 0},
		DisableResize:    true,
		Frameless:        true,
		// 3. Native blur configuration for Windows
		Windows: &windows.Options{
			WebviewIsTransparent: true,         // Let CSS glass show through
			WindowIsTranslucent:  true,         // Enable window translucency
			BackdropType:         windows.Mica, // Or windows.Acrylic / windows.Tabbed
		},
		// Mac: &mac.Options{
		// 	Titlebar:             mac.TitlebarHiddenOrAppearsOnHover(),
		// 	WebviewIsTransparent: true,
		// 	WindowIsTranslucent:  true,
		// 	About: &mac.AboutInfo{
		// 		Title:   "mfclient",
		// 		Message: "Raycast Glass Style App",
		// 	},
		// },
		OnStartup: app.startup,
		Bind: []interface{}{
			app,
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}
