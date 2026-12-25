# Security

## Reporting a problem

Please **don't open a public issue** for a security problem. Instead, use GitHub's private
reporting: the **Security** tab of this repository › **Report a vulnerability**. Say what you
found, how to make it happen, and which version (at the bottom of Luna's settings).

You'll get an answer as soon as possible. This is a small volunteer project, so please allow a few
days. Once a fix is released, you're welcome to write about what you found, and you'll be thanked in
the release notes unless you'd rather not be.

## Supported versions

Only the newest release gets fixes. Luna tells you when there's a new one.

## How Luna protects things

- **The window** is a page served by Luna itself. It answers only on this computer (127.0.0.1), and
  what it can do (fetching feeds, opening links, updating) works only from its own window. Requests
  from other web pages are refused.
- **News feeds** come from the websites you choose, so Luna doesn't trust them. Headlines are shown
  as plain text, only ordinary web links can be opened, and very large feeds are cut off. The
  websites you add see a request from your PC, as they would if you visited them.
- **Updates** come from this project's releases. Luna only installs a program whose signature and
  checksum match the key built into it, and goes back to the old version if the new one doesn't start.
- **Your town** is looked up in a list inside Luna, and stays on your PC. Only if you press **Find me**
  does Luna ask your browser and Windows for your location, which can use Microsoft's or Google's
  location service.
- **Nothing else is sent anywhere.** Luna has no accounts and collects nothing. Your settings are kept
  on your PC, in `%AppData%\Luna`.
