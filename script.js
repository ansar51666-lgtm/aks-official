import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, collection, getDocs, updateDoc, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/* SETUP REQUIRED: paste your Firebase web-app config here and set the one admin Gmail below. */
const firebaseConfig = {
  apiKey: "PASTE_FIREBASE_API_KEY",
  authDomain: "PASTE_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  appId: "PASTE_FIREBASE_APP_ID"
};
const ADMIN_EMAIL = "PUT_YOUR_ADMIN_GMAIL_HERE".toLowerCase();

const $ = id => document.getElementById(id);
const modal = $("authModal"), message = $("authMessage");
let auth, db, ready = false, currentUser = null;
const configured = !firebaseConfig.apiKey.startsWith("PASTE_") &&
  !firebaseConfig.projectId.startsWith("PASTE_") &&
  !ADMIN_EMAIL.startsWith("PUT_");

if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app); db = getFirestore(app); ready = true;
  onAuthStateChanged(auth, async user => {
    currentUser = user;
    if (user) await renderAccount(user);
    else { $("adminPanel").classList.add("hidden"); $("accountState").classList.add("hidden"); }
  });
  getRedirectResult(auth).catch(err => showError(err));
} else {
  console.warn("AKS portal UI is ready, but Firebase configuration and admin Gmail are not set.");
}
function say(text) { message.textContent = text; }
function showError(err) { say(err?.message || "Something went wrong. Please try again."); }
function openModal(mode="login") { modal.classList.remove("hidden"); showForm(mode); say(ready ? "" : "Setup pending: Firebase project settings and your admin Gmail must be added before accounts can be created."); }
function closeModal() { modal.classList.add("hidden"); }
function showForm(mode) {
  $("modalTitle").textContent = mode === "signup" ? "Create account" : "Login";
  $("loginForm").classList.toggle("hidden", mode !== "login");
  $("signupForm").classList.toggle("hidden", mode !== "signup");
  $("accountState").classList.add("hidden"); $("adminPanel").classList.add("hidden");
}
function requireFirebase() { if (!ready) { say("Firebase is not connected yet. Add your Firebase web config and admin Gmail in script.js first."); return false; } return true; }
$("menu").addEventListener("click", () => $("nav").classList.toggle("open"));
$("nav").querySelectorAll("a").forEach(a => a.addEventListener("click", () => $("nav").classList.remove("open")));
$("year").textContent = new Date().getFullYear();
$("openLogin").onclick = () => openModal("login");
$("openSignup").onclick = () => openModal("signup");
$("closeModal").onclick = closeModal;
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
$("toSignup").onclick = () => showForm("signup");
$("toLogin").onclick = () => showForm("login");
$("chatButton").onclick = () => window.open("https://wa.me/923333397579?text=Assalam-o-Alaikum%2C%20AKS%20support", "_blank", "noopener");

$("signupForm").addEventListener("submit", async e => {
 e.preventDefault(); if (!requireFirebase()) return;
 const name=$("signupName").value.trim(), username=$("signupUsername").value.trim(), email=$("signupEmail").value.trim().toLowerCase(), password=$("signupPassword").value;
 try {
  const cred=await createUserWithEmailAndPassword(auth,email,password);
  await setDoc(doc(db,"users",cred.user.uid),{uid:cred.user.uid,name,username,email,status:"pending",createdAt:serverTimestamp()});
  say("Signup successful. Your request is pending Admin approval. You can use the portal after approval.");
  $("signupForm").classList.add("hidden");
 } catch(err){showError(err);}
});
$("loginForm").addEventListener("submit", async e => {
 e.preventDefault(); if (!requireFirebase()) return;
 try { await signInWithEmailAndPassword(auth,$("loginEmail").value.trim(),$("loginPassword").value); }
 catch(err){showError(err);}
});
$("forgotBtn").onclick = async () => {
 if (!requireFirebase()) return;
 const email=$("loginEmail").value.trim();
 if(!email){say("Enter your Gmail address first, then tap Forgot password.");return;}
 try{await sendPasswordResetEmail(auth,email);say("Password reset email sent. Check your inbox and spam folder.");}catch(err){showError(err);}
};
async function renderAccount(user) {
 $("loginForm").classList.add("hidden"); $("signupForm").classList.add("hidden");
 $("accountState").classList.remove("hidden");
 const isAdmin=user.email?.toLowerCase()===ADMIN_EMAIL;
 if(isAdmin){$("accountState").innerHTML=`<div class="statebox">Signed in as <b>${escapeHtml(user.email)}</b><br>Administrator access.</div><button class="goldbtn" id="logoutBtn">LOG OUT</button>`; $("adminPanel").classList.remove("hidden"); $("logoutBtn").onclick=()=>signOut(auth); await loadUsers(); return;}
 try {
  const snap=await getDoc(doc(db,"users",user.uid));
  const status=snap.exists()?snap.data().status:"pending";
  const copy=status==="approved"?"Your account is approved. Welcome to AKS OFFICIAL.":status==="rejected"?"Your account request was not approved. Please contact AKS support.":"Your account is waiting for Admin approval.";
  $("accountState").innerHTML=`<div class="statebox"><b>${escapeHtml(user.email||"")}</b><br>Account status: <b>${escapeHtml(status)}</b><br>${copy}</div><button class="goldbtn" id="logoutBtn">LOG OUT</button>`;
  $("logoutBtn").onclick=()=>signOut(auth);
 }catch(err){showError(err);}
}
async function loadUsers(){
 const list=$("userList"); list.textContent="Loading account requests…";
 try{
  const snap=await getDocs(query(collection(db,"users"),orderBy("createdAt","desc")));
  if(snap.empty){list.textContent="No registrations yet.";return;}
  list.innerHTML="";
  snap.forEach(s=>{
   const u=s.data(), row=document.createElement("div");row.className="user-row";
   row.innerHTML=`<b>${escapeHtml(u.name||"")}</b><br>Username: ${escapeHtml(u.username||"")}<br>Email: ${escapeHtml(u.email||"")}<br>Status: <b>${escapeHtml(u.status||"pending")}</b>`;
   if(u.status!=="approved"){const b=document.createElement("button");b.className="approve";b.textContent="Approve";b.onclick=()=>changeStatus(s.id,"approved");row.appendChild(b);}
   if(u.status!=="rejected"){const b=document.createElement("button");b.className="reject";b.textContent="Reject";b.onclick=()=>changeStatus(s.id,"rejected");row.appendChild(b);}
   list.appendChild(row);
  });
 }catch(err){list.textContent="Could not load users: "+err.message;}
}
async function changeStatus(uid,status){try{await updateDoc(doc(db,"users",uid),{status,reviewedAt:serverTimestamp()});say("Account status updated.");await loadUsers();}catch(err){showError(err);}}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
