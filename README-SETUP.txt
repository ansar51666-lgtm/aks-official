AKS OFFICIAL — website + account approval starter

Included:
- index.html, style.css: responsive public website and login/signup UI
- script.js: Firebase email/password auth, password reset, user pending state, single-admin approval panel
- firestore.rules: basic Firestore rules for one administrator

IMPORTANT: It is not live-authenticated until Firebase setup is completed.
1. Create a Firebase project at https://console.firebase.google.com/
2. Add a Web App and copy its config into firebaseConfig in script.js.
3. Enable Authentication > Sign-in method > Email/Password.
4. Create Firestore Database.
5. Put your own Gmail in ADMIN_EMAIL in script.js and the matching email in firestore.rules.
6. Publish firestore.rules in Firestore > Rules.
7. Upload the site files to GitHub Pages / your hosting.
8. Test signup using a second Gmail; log in as the admin Gmail to approve it.

Google/Gmail OAuth sign-in is not yet enabled; current signup uses an email address and password. The user can use a Gmail address, and Forgot Password sends Firebase's reset email. Do not share Firebase private service-account keys in client-side files.
