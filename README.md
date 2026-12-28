# Prosto Shorts Blocker

[Website](https://tazaq.github.io/prosto-shorts-blocker/) · [Download ZIP](https://github.com/TAZAQ/prosto-shorts-blocker/releases/latest/download/prosto-shorts-blocker.zip) · [Privacy](https://tazaq.github.io/prosto-shorts-blocker/privacy/) · [Builds](https://github.com/TAZAQ/prosto-shorts-blocker/actions/workflows/build.yml)

Hide Shorts on YouTube and send Shorts links to your [Subscriptions feed](https://www.youtube.com/feed/subscriptions). A single switch controls both behaviors.

## Install in Chrome

1. Download the [release ZIP](https://github.com/TAZAQ/prosto-shorts-blocker/releases/latest/download/prosto-shorts-blocker.zip) and extract it to a folder you will keep.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Choose **Load unpacked** and select the folder containing `manifest.json`.
4. Refresh existing YouTube tabs. Pin the extension for easy access to its switch.

Blocking is on by default. To watch a Short, open the toolbar popup, turn off **Block Shorts**, then reopen the original link. Turn blocking back on to restore it in all open YouTube tabs. If a Short is open, that tab goes to Subscriptions.

The unpacked version updates manually. Extract the new release into the same folder and click **Reload** in Chrome's extension manager.

## How it works

The Manifest V3 content script runs on the main, www and mobile YouTube sites over HTTPS. CSS hides Shorts shelves, cards, navigation entries and channel tabs as YouTube loads and recycles them. A small observer handles filters that have text but no link. Direct visits and in-page navigation to `/shorts` or `/shorts/…` use `location.replace('/feed/subscriptions')`. YouTube may ask you to sign in to see your subscriptions.

Ordinary `/watch` links and comments are left alone. There is no background worker, external code, network service, analytics or account. The only permission is `storage`, used to save a single boolean in `chrome.storage.local`.

YouTube experiments can change the layout. [Report a missed Shorts surface](https://github.com/TAZAQ/prosto-shorts-blocker/issues) with the page type and Chrome version. Please omit private information.

## Develop and release

Load the `extension/` folder directly to develop. Packaging requires Node.js 22 or newer and either Windows' built-in `tar.exe` or the `zip` command on macOS and Linux. There are no npm dependencies.

```sh
npm test
npm run build
```

The build checks script syntax and packages only runtime files into `dist/prosto-shorts-blocker.zip`, with the manifest at its root. To test a release, extract that ZIP and load it like a user would.

GitHub Actions tests and builds pull requests and pushes to `main`. On `main`, a new version in `extension/manifest.json` creates a matching GitHub release with a downloadable ZIP. Existing releases stay unchanged. Chrome Web Store submission is separate.

### Smoke test

- Check Home, Search, Subscriptions, channel tabs and the sidebar. Scroll to load more cards.
- Open a Shorts link in a new tab, then follow one inside YouTube. Both should land on Subscriptions.
- Toggle blocking off. Verify the controls reappear without a refresh and a Short stays open after reloading.
- Toggle it on from another tab. Verify the open Short redirects, normal videos continue and other sites are unaffected.

## License

[MIT](LICENSE). Independent project by [TAZAQ](https://tazaq.github.io/).
