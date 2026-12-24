# iOS app (Capacitor)

The iOS app wraps the same web app in a native shell with Capacitor 9. The only native code is speech: in the app,
`speak()` uses the system voices through `@capacitor-community/text-to-speech`, so speech works offline and the voice
list is the device's own. In a browser the Web Speech API is used, as before.

This wrapper is for distribution (TestFlight, App Store). It is not the Swift Student Challenge entry, which has to be
written by hand in Swift.

## Build

Needs a Mac with Xcode 26 or later, Node 24 or later, and an Apple Developer account for device builds and TestFlight.

```bash
npm install
npm run ios:sync      # copies the web app into www/ and then into the Xcode project
npm run ios:open      # opens ios/App/App.xcodeproj in Xcode
```

In Xcode: select the App target, set Signing & Capabilities to the developer team, then Product > Run on a device, or
Product > Archive to upload to TestFlight. Run `npm run ios:sync` again after any change to the web files.

## What is set

| Item | Value |
|---|---|
| Bundle identifier | `com.ryanjian.neurovoice` (in `capacitor.config.json`; change before the first upload if needed) |
| Display name | NeuroVoice |
| Icon and splash | generated from `icon.svg` (1024 px, opaque) |
| Data | none leaves the device; phrases and word history stay in the app's local storage |

## Before App Store submission

- Privacy nutrition label: "Data Not Collected".
- Screenshots at 6.9" and 13" sizes (board, switch scanning, phrases).
- Review notes: explain switch scanning and dwell, and that the app is an AAC keyboard, not a medical device.
- Test with VoiceOver and Switch Control on a real device.
