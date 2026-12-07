# Building the iPhone app (needs a Mac)

You need: a Mac with Xcode 16+, Node.js 20+, and an Apple Developer account ($99/year) to share the app.

1. Unzip this project and open Terminal in the folder.
2. `npm install`
3. `npm run build`
4. `npx cap sync ios`
5. `npx cap open ios`   (opens Xcode)
6. In Xcode: click the **App** target → **Signing & Capabilities** → choose your Team.
   Bundle Identifier is already `com.kalinga.conquest` (change it if Apple says it is taken).
7. Plug in an iPhone and press Run (▶) to test on your own phone, or:
8. **Product → Archive → Distribute App → App Store Connect → Upload**, then in
   App Store Connect open **TestFlight** and invite testers by email or public link.

App name: COSMOS Offsite 2027. Icon is already installed (ios/App/App/Assets.xcassets/AppIcon.appiconset).
Demo login: demo / demo
