// تسجيل الدخول وإنشاء الحسابات (يحتاج crypto.js قبله)
// ملاحظة: هذا تخزين محلي للتجربة فقط. الحماية الحقيقية تحتاج سيرفر.

const ROLE_STORE = { user: "users", organizer: "organizers" };

async function passwordMatches(stored, input) {
  if (typeof stored !== "string") return false;
  if (!stored.startsWith("{")) return stored === input; // حسابات قديمة غير مشفرة
  try {
    return (await AESGCM.decryptString(stored)) === input;
  } catch {
    return false;
  }
}

async function signIn(role, email, password) {
  const list = readJSON(ROLE_STORE[role], []);
  const normalized = email.trim().toLowerCase();
  for (const acc of list) {
    if ((acc.email || "").toLowerCase() !== normalized) continue;
    if (await passwordMatches(acc.password, password)) {
      const session = { ...acc, role };
      delete session.password;
      writeJSON("loggedInUser", session);
      return session;
    }
  }
  return null;
}

async function signUp(role, data) {
  const key = ROLE_STORE[role];
  const list = readJSON(key, []);
  const email = data.email.trim().toLowerCase();
  if (list.some((a) => (a.email || "").toLowerCase() === email)) {
    return "هذا البريد مسجّل من قبل. سجّل دخول أو استخدم بريد ثاني.";
  }
  const account = { ...data, email, type: role, password: await AESGCM.encryptString(data.password) };
  list.push(account);
  writeJSON(key, list);
  return null;
}

async function setPassword(role, email, newPassword) {
  const key = ROLE_STORE[role];
  const list = readJSON(key, []);
  const acc = list.find((a) => (a.email || "").toLowerCase() === email.toLowerCase());
  if (!acc) return false;
  acc.password = await AESGCM.encryptString(newPassword);
  writeJSON(key, list);
  return true;
}

function findAccount(role, email) {
  return readJSON(ROLE_STORE[role], []).find(
    (a) => (a.email || "").toLowerCase() === email.trim().toLowerCase()
  );
}

function checkNewPassword(pw, confirm) {
  if (pw.length < 8) return "كلمة المرور لازم تكون ٨ أحرف أو أكثر.";
  if (pw !== confirm) return "كلمتا المرور مو متطابقتين.";
  return null;
}
