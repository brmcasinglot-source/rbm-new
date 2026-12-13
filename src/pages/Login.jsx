import { useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import logo from "../assets/logo.png";
import cnhs from "../assets/cnhs.jpg";
import RegistrationConsent from "../components/RegistrationConsent.jsx";
import "../styles/Login.css";
import {
  signIn,
  signUpStudent,
  isStudentLrnTaken,
  verifyStudentEmail,
  resendConfirmationEmail,
  sendPasswordResetEmail,
  updatePassword,
  signOut as signOutUser,
  verifyLoginOtp,
  resendLoginOtp,
} from "../lib/auth.js";
import { getGradeSections, GRADE_OPTIONS } from "../data/store.js";
import { optimizeImageFile } from "../lib/imageOptimization.js";
import { checkImageQuality } from "../utils/imageQuality.js";
import { cleanStudentName, scanStudentIdFront, studentNamesMatch } from "../lib/studentIdOcr.js";

const MAX_STUDENT_ID_IMAGE_SIZE = 350_000;

async function prepareStudentIdImage(file) {
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP image.");
  }

  const optimizedFile = await optimizeImageFile(file, {
    maxDimension: 1200,
    maxSizeBytes: MAX_STUDENT_ID_IMAGE_SIZE,
    forceWebp: true,
    backgroundColor: "#ffffff",
    qualitySteps: [0.68, 0.56, 0.46, 0.36],
  });
  if (optimizedFile.size > MAX_STUDENT_ID_IMAGE_SIZE) {
    throw new Error("Each ID photo must be under 350 KB after compression. Please take a closer, clearer photo with less background.");
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the image. Please try again."));
    reader.readAsDataURL(optimizedFile);
  });
  return { dataUrl, name: optimizedFile.name };
}

function getPasswordStrength(password) {
  const checks = [
    password.length >= 8,
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const labels = ["", "Very weak", "Weak", "Fair", "Good", "Strong"];
  const colors = ["#cbd5e1", "#ef4444", "#f97316", "#eab308", "#3b82f6", "#16a34a"];
  return { checks, score, label: labels[score], color: colors[score] };
}

export default function Login() {
  const navigate = useNavigate();

  const [mode,     setMode]     = useState(() => {
    const requestedMode = new URLSearchParams(window.location.search).get("mode");
    return ["reset", "verify", "login-otp", "forgot"].includes(requestedMode) ? requestedMode : "login";
  });
  const [email,    setEmail]    = useState(() => new URLSearchParams(window.location.search).get("email") || "");
  const [verifyCode, setVerifyCode] = useState("");
  const [loginOtpCode, setLoginOtpCode] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [error,    setError]    = useState("");
  const [success,  setSuccess]  = useState("");
  const [loading,  setLoading]  = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmNewPass, setShowConfirmNewPass] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);

  // Registration fields
  const [regName,    setRegName]    = useState("");
  const [regLRN,     setRegLRN]     = useState("");
  const [lrnCheckStatus, setLrnCheckStatus] = useState("idle");
  const [lrnCheckMessage, setLrnCheckMessage] = useState("");
  const lrnCheckRequestId = useRef(0);
  const [regEmail,   setRegEmail]   = useState("");
  const [regPass,    setRegPass]    = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [regAge,     setRegAge]     = useState("");
  const [regSex,     setRegSex]     = useState("");
  const [regGrade,   setRegGrade]   = useState("");
  const [regSection, setRegSection] = useState("");
  const [regAcceptedPolicies, setRegAcceptedPolicies] = useState(false);
  const [regStudentIdImages, setRegStudentIdImages] = useState({ front: null });
  const [regStudentIdScan, setRegStudentIdScan] = useState(null);
  const [studentIdImageErrors, setStudentIdImageErrors] = useState({ front: "" });
  const [processingIdImage, setProcessingIdImage] = useState(false);
  const studentIdFileInputs = useRef({});
  const [showRegPass, setShowRegPass] = useState(false);
  const passwordStrength = getPasswordStrength(regPass);
  const resetPasswordStrength = getPasswordStrength(newPassword);
  const studentIdHasReadableDetails = Boolean(
    regStudentIdScan?.name && /^\d{12}$/.test(regStudentIdScan.lrn)
  );
  const studentIdDetailsMatch = Boolean(
    regStudentIdScan &&
    (!studentIdHasReadableDetails ||
      (regLRN === regStudentIdScan.lrn &&
        studentNamesMatch(regName, regStudentIdScan.name)))
  );

  // Used for the registration guidance below the submit button.
  const isRegisterFormComplete =
    regName.trim() && regLRN.length === 12 && regEmail.trim() && regAge &&
    regSex && regGrade && regSection && regPass && regConfirm &&
    regStudentIdImages.front && regAcceptedPolicies;

  // Admin-managed sections per grade (Grade & Sections page)
  const [gradeSectionsList, setGradeSectionsList] = useState([]);
  useEffect(() => {
    if (mode !== "register") return;
    getGradeSections().then(setGradeSectionsList).catch(() => setGradeSectionsList([]));
  }, [mode]);
  const sectionsForGrade = gradeSectionsList.filter((s) => s.grade === regGrade);

  const resetForm = () => {
    setEmail(""); setPassword(""); setError(""); setSuccess("");
    setRememberDevice(true);
    setVerifyCode(""); setResetCode("");
    setNewPassword(""); setConfirmNewPassword("");
    setRegName(""); setRegLRN(""); setRegEmail(""); setRegPass(""); setRegConfirm("");
    lrnCheckRequestId.current += 1;
    setLrnCheckStatus("idle"); setLrnCheckMessage("");
    setRegAge(""); setRegSex(""); setRegGrade(""); setRegSection("");
    setRegAcceptedPolicies(false);
    setRegStudentIdImages({ front: null });
    setRegStudentIdScan(null);
    setStudentIdImageErrors({ front: "" });
    setProcessingIdImage(false);
  };

  const switchMode = (m) => {
    setMode(m);
    resetForm();
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  // ── LOGIN ─────────────────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);

    const result = await signIn(email.trim(), password, { rememberDevice });

    setLoading(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    if (result.needsLoginOtp) {
      setPassword("");
      setLoginOtpCode("");
      setMode("login-otp");
      setSuccess("A 6-digit sign-in code was sent to your email.");
      window.history.replaceState({}, document.title, `${window.location.pathname}?mode=login-otp&email=${encodeURIComponent(email.trim())}`);
      return;
    }
    navigate(result.role === "admin" ? "/admindashboard" : "/studentdashboard");
  };

  const handleLoginOtpVerification = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!/^\d{6}$/.test(loginOtpCode.trim())) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }
    setLoading(true);
    const result = await verifyLoginOtp(email.trim(), loginOtpCode.trim(), rememberDevice);
    setLoading(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    navigate(result.role === "admin" ? "/admindashboard" : "/studentdashboard");
  };

  const handleResendLoginOtp = async () => {
    setError("");
    setSuccess("");
    setLoading(true);
    const result = await resendLoginOtp(email.trim());
    setLoading(false);
    if (!result.success) setError(result.error);
    else setSuccess("A new sign-in code was sent to your email.");
  };

  const handlePasswordResetRequest = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter the email address you used to register.");
      return;
    }

    setLoading(true);
    try {
      const result = await sendPasswordResetEmail(email.trim());
      if (!result.success) {
        setError(result.error);
        return;
      }
      setMode("reset");
      setSuccess("If an account exists for this email, a 6-digit password reset code has been sent. Check your inbox and spam folder.");
      window.history.replaceState({}, document.title, `${window.location.pathname}?mode=reset&email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setError(`Could not send the reset email: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (resetPasswordStrength.score < 5) {
      setError("Choose a strong password that meets all the requirements.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError("The passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const result = await updatePassword(email.trim(), resetCode.trim(), newPassword);
      if (!result.success) {
        setError(result.error);
        return;
      }
      await signOutUser();
      setNewPassword("");
      setConfirmNewPassword("");
      setPassword("");
      setResetCode("");
      setSuccess("Your password has been reset. You can now sign in with your new password.");
      setMode("login");
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (err) {
      setError(`Could not update your password: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailVerification = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!/^\d{6}$/.test(verifyCode.trim())) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }

    setLoading(true);
    const result = await verifyStudentEmail(email.trim(), verifyCode.trim());
    setLoading(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setMode("login");
    setPassword("");
    setVerifyCode("");
    setSuccess("Email verified. Your student account is approved. You can now sign in.");
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  const handleResendSignupCode = async () => {
    setError("");
    setSuccess("");
    setLoading(true);
    const result = await resendConfirmationEmail(email.trim());
    setLoading(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setSuccess("A new verification code has been sent to your email.");
  };

  const checkStudentLrnAvailability = async (value) => {
    const lrn = String(value).trim();
    const requestId = ++lrnCheckRequestId.current;
    if (!/^\d{12}$/.test(lrn)) {
      setLrnCheckStatus("idle");
      setLrnCheckMessage("");
      return false;
    }

    setLrnCheckStatus("checking");
    setLrnCheckMessage("");
    try {
      const taken = await isStudentLrnTaken(lrn);
      if (requestId !== lrnCheckRequestId.current) return false;

      if (taken) {
        const message = "An account already exists for this student ID.";
        setLrnCheckStatus("taken");
        setLrnCheckMessage(message);
        setError(message);
        return false;
      }

      setLrnCheckStatus("available");
      setLrnCheckMessage("LRN is available.");
      return true;
    } catch (checkError) {
      if (requestId !== lrnCheckRequestId.current) return false;
      const message = `Could not verify this LRN. ${checkError.message}`;
      setLrnCheckStatus("error");
      setLrnCheckMessage(message);
      setError(message);
      return false;
    }
  };

  const handleStudentIdImage = async (side, file) => {
    if (!file) return;
    setError("");
    setStudentIdImageErrors((current) => ({ ...current, [side]: "" }));
    setRegStudentIdImages((current) => ({ ...current, [side]: null }));
    if (side === "front") {
      setRegStudentIdScan(null);
      setRegGrade("");
      setRegSection("");
    }
    setProcessingIdImage(true);
    try {
      const quality = await checkImageQuality(file);
      if (import.meta.env.DEV) {
        console.debug(`Student ID ${side} image blur score:`, quality.blurScore);
      }
      if (!quality.ok && !(side === "front" && quality.reason === "blurry")) {
        const messages = {
          blurry: "This photo is blurry. Please retake it.",
          "too-dark": "This photo is too dark. Please retake it in better lighting.",
          "too-bright": "This photo is too bright. Please reduce the glare and retake it.",
          "too-small": "This photo is too small. Use an image at least 600 × 400 pixels.",
          "invalid-image": "Choose a JPG, PNG, or WebP image.",
        };
        setStudentIdImageErrors((current) => ({
          ...current,
          [side]: messages[quality.reason] || "This photo could not be checked. Please retake it.",
        }));
        return;
      }

      const scan = side === "front" ? await scanStudentIdFront(file) : null;
      const image = await prepareStudentIdImage(file);
      setRegStudentIdImages((current) => ({ ...current, [side]: image }));
      if (scan) {
        setRegStudentIdScan(scan);
        setRegName(cleanStudentName(scan.name));
        setRegLRN(scan.lrn);

        const matchingGrade = GRADE_OPTIONS.find(
          (grade) => grade.toLowerCase() === scan.grade.toLowerCase()
        );
        if (matchingGrade) {
          setRegGrade(matchingGrade);
          const matchingSection = gradeSectionsList.find(
            (item) =>
              item.grade === matchingGrade &&
              item.section.toLowerCase() === scan.section.toLowerCase()
          );
          setRegSection(matchingSection?.section || "");
        }
        if (/^\d{12}$/.test(scan.lrn)) {
          await checkStudentLrnAvailability(scan.lrn);
        }
      }
    } catch (imageError) {
      setStudentIdImageErrors((current) => ({ ...current, [side]: imageError.message }));
    } finally {
      setProcessingIdImage(false);
    }
  };

  // ── REGISTER ──────────────────────────────────────────────────────────────
  const handleRegister = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");

    if (!regAcceptedPolicies) {
      setError("Accept both to create your account.");
      return;
    }
    if (!regName.trim() || !regLRN || !regEmail.trim() || !regPass || !regConfirm ||
        !regAge || !regSex || !regGrade || !regSection.trim()) {
      setError("Please fill in all required fields.");
      return;
    }
    if (!regStudentIdImages.front) {
      setError("Upload the front photo of your student ID.");
      return;
    }
    if (!regStudentIdScan) {
      setError("Scan a readable front photo of your student ID before signing up.");
      return;
    }
    if (!studentIdDetailsMatch) {
      setError("The name and LRN in the form must match the student ID.");
      return;
    }
    if (regLRN.length !== 12) {
      setError("LRN must be exactly 12 digits.");
      return;
    }
    if (!(await checkStudentLrnAvailability(regLRN))) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (isNaN(regAge) || Number(regAge) < 10 || Number(regAge) > 25) {
      setError("Please enter a valid age (10–25).");
      return;
    }
    if (passwordStrength.score < 5) {
      setError("Please choose a strong password using all the requirements shown.");
      return;
    }
    if (regPass !== regConfirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const result = await signUpStudent({
      name:     regName.trim(),
      lrn:      regLRN,
      email:    regEmail.trim(),
      password: regPass,
      age:      Number(regAge),
      sex:      regSex,
      grade:    regGrade,
      section:  regSection.trim(),
      studentIdFront: regStudentIdImages.front.dataUrl,
      consentAccepted: regAcceptedPolicies,
    });
    setLoading(false);

    if (!result.success) {
      setError(result.error)
      return;
    }

    setRegStudentIdImages({ front: null });
    setRegStudentIdScan(null);
    setEmail(regEmail.trim());
    setVerifyCode("");
    setMode("verify");
    setSuccess("A 6-digit verification code was sent to your email. Enter it below to finish creating your account.");
    window.history.replaceState({}, document.title, `${window.location.pathname}?mode=verify&email=${encodeURIComponent(regEmail.trim())}`);
  };

  return (
    <div className="login-page">

      {/* ── LEFT PANEL ── */}
      <div
        className="login-left-panel"
        style={{
          backgroundImage:    `url(${cnhs})`,
          backgroundSize:     "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="left-content">
          <div className="logo-box">
            <img src={logo} alt="CNHS Logo" />
          </div>
          <h2>CASINGLOT NATIONAL HIGH SCHOOL</h2>
          <h3>Bullying Reporting &amp; Management System  </h3>
          <p className="tagline">A safer school starts with speaking up.</p>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="login-right-panel">
        <div className="login-card">

          {/* SIGN IN / SIGN UP TOGGLE */}
          {["login", "register"].includes(mode) && (
            <div className="role-toggle">
              <button
                type="button"
                className={`role-btn ${mode === "login" ? "active" : ""}`}
                onClick={() => switchMode("login")}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`role-btn ${mode === "register" ? "active" : ""}`}
                onClick={() => switchMode("register")}
              >
                Sign Up
              </button>
            </div>
          )}

          {mode === "login-otp" ? (
            <>
              <h2>Confirm it’s you</h2>
              <p className="login-sub">Enter the 6-digit sign-in code sent to {email}. This code expires in 10 minutes.</p>
              <form onSubmit={handleLoginOtpVerification} noValidate>
                <div className="input-group">
                  <label className="input-label">Sign-in Code</label>
                  <input
                    className={`input ${error ? "input-error" : ""}`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={loginOtpCode}
                    onChange={(event) => { setLoginOtpCode(event.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
                  />
                </div>
                <label className="remember-device">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(event) => setRememberDevice(event.target.checked)}
                  />
                  <span>
                    <strong>Remember me</strong>
                  </span>
                </label>
                {error && <div className="login-error"><span>⚠</span> {error}</div>}
                {success && <div className="login-success"><span>✓</span> {success}</div>}
                <button className={`login-btn ${loading ? "loading" : ""}`} type="submit" disabled={loading}>
                  {loading ? "Verifying…" : "Verify and Sign In"}
                </button>
              </form>
              <button className="back-btn" type="button" onClick={handleResendLoginOtp} disabled={loading}>
                {loading ? "Sending…" : "Resend code"}
              </button>
              <button className="back-btn" type="button" onClick={() => switchMode("login")}>← Back to Sign In</button>
            </>
          ) : mode === "verify" ? (
            <>
              <h2>Verify your email</h2>
              <p className="login-sub">Enter the 6-digit code sent to {email}. You can request another code after 10 minutes.</p>
              <form onSubmit={handleEmailVerification} noValidate>
                <div className="input-group">
                  <label className="input-label">Verification Code</label>
                  <input
                    className={`input ${error ? "input-error" : ""}`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={verifyCode}
                    onChange={(event) => { setVerifyCode(event.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
                  />
                </div>
                {error && <div className="login-error"><span>⚠</span> {error}</div>}
                {success && <div className="login-success"><span>✓</span> {success}</div>}
                <button className={`login-btn ${loading ? "loading" : ""}`} type="submit" disabled={loading}>
                  {loading ? "Verifying…" : "Verify Email"}
                </button>
              </form>
              <button className="back-btn" type="button" onClick={handleResendSignupCode} disabled={loading}>
                {loading ? "Sending…" : "Resend code"}
              </button>
              <button className="back-btn" type="button" onClick={() => switchMode("login")}>← Back to Sign In</button>
            </>
          ) : mode === "reset" ? (
            <>
              <h2>Set a new password</h2>
              <p className="login-sub">Enter the code sent to {email} and choose a new password. You have 2 attempts to enter the code.</p>
              <form onSubmit={handlePasswordUpdate} noValidate>
                <div className="input-group">
                  <label className="input-label">6-digit Reset Code</label>
                  <input
                    className={`input ${error ? "input-error" : ""}`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={resetCode}
                    onChange={(event) => { setResetCode(event.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">New Password</label>
                  <div className="input-wrap">
                    <input
                      className={`input ${error ? "input-error" : ""}`}
                      type={showNewPass ? "text" : "password"}
                      placeholder="Choose a strong password"
                      value={newPassword}
                      onChange={(event) => { setNewPassword(event.target.value); setError(""); }}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="show-pass-btn"
                      onClick={() => setShowNewPass((show) => !show)}
                      aria-label={showNewPass ? "Hide new password" : "Show new password"}
                      aria-pressed={showNewPass}
                    >
                      {showNewPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {newPassword && (
                    <div className="password-strength" aria-live="polite">
                      <div className="password-strength-header">
                        <span>Password strength</span>
                        <strong style={{ color: resetPasswordStrength.color }}>{resetPasswordStrength.label}</strong>
                      </div>
                      <div className="password-strength-bars">
                        {[1, 2, 3, 4, 5].map((bar) => (
                          <span key={bar} style={{ backgroundColor: bar <= resetPasswordStrength.score ? resetPasswordStrength.color : "#e2e8f0" }} />
                        ))}
                      </div>
                      <ul className="password-requirements">
                        <li className={resetPasswordStrength.checks[0] ? "met" : ""}>8 or more characters</li>
                        <li className={resetPasswordStrength.checks[1] ? "met" : ""}>Lowercase letter</li>
                        <li className={resetPasswordStrength.checks[2] ? "met" : ""}>Uppercase letter</li>
                        <li className={resetPasswordStrength.checks[3] ? "met" : ""}>Number</li>
                        <li className={resetPasswordStrength.checks[4] ? "met" : ""}>Special character</li>
                      </ul>
                    </div>
                  )}
                </div>
                <div className="input-group">
                  <label className="input-label">Confirm New Password</label>
                  <div className="input-wrap">
                    <input
                      className={`input ${error && confirmNewPassword ? "input-error" : ""}`}
                      type={showConfirmNewPass ? "text" : "password"}
                      placeholder="Re-enter your new password"
                      value={confirmNewPassword}
                      onChange={(event) => { setConfirmNewPassword(event.target.value); setError(""); }}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="show-pass-btn"
                      onClick={() => setShowConfirmNewPass((show) => !show)}
                      aria-label={showConfirmNewPass ? "Hide confirmation password" : "Show confirmation password"}
                      aria-pressed={showConfirmNewPass}
                    >
                      {showConfirmNewPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                {error && <div className="login-error"><span>⚠</span> {error}</div>}
                {success && <div className="login-success"><span>✓</span> {success}</div>}
                <button className={`login-btn ${loading ? "loading" : ""}`} type="submit" disabled={loading}>
                  {loading ? "Updating password…" : "Reset Password"}
                </button>
              </form>
              <button className="back-btn" type="button" onClick={() => switchMode("login")}>← Back to Sign In</button>
            </>
          ) : mode === "forgot" ? (
            <>
              <h2>Forgot your password?</h2>
              <p className="login-sub">Enter the email address linked to your account. We’ll send you a 6-digit password reset code.</p>
              <form onSubmit={handlePasswordResetRequest} noValidate>
                <div className="input-group">
                  <label className="input-label">Email Address</label>
                  <input
                    className={`input ${error ? "input-error" : ""}`}
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(event) => { setEmail(event.target.value); setError(""); setSuccess(""); }}
                    autoComplete="email"
                    required
                  />
                </div>
                {error && <div className="login-error"><span>⚠</span> {error}</div>}
                {success && <div className="login-success"><span>✓</span> {success}</div>}
                <button className={`login-btn ${loading ? "loading" : ""}`} type="submit" disabled={loading}>
                  {loading ? "Sending code…" : "Send Reset Code"}
                </button>
              </form>
              <button className="back-btn" type="button" onClick={() => setMode("login")}>← Back to Sign In</button>
            </>
          ) : mode === "register" ? (
            <>
              <h2>Let's get you set up!</h2>
              <p className="login-sub">Just a few details to create your student account</p>

              <form onSubmit={handleRegister} noValidate>
                <div className="input-group">
                  <label className="input-label">Front of Student ID *</label>
                  <p className="student-id-upload-help">
                    Upload a clear photo sa front side sa imong student ID. Make sure nga <strong>portrait orientation (vertical)</strong> ang ID, properly aligned, ug dili blurry. Ensure nga readable ug klaro ang tanang details sa ID. Likayi ang unnecessary objects, filters, or anything nga makatakip sa important details sa imong student ID. <strong>Note:</strong> Valid student ID gikan sa Casinglot National High School lamang ang dawaton.
                  </p>
                  <button
                    type="button"
                    className={`student-id-front-card ${regStudentIdImages.front ? "has-image" : ""}`}
                    disabled={processingIdImage || loading}
                    onClick={() => studentIdFileInputs.current["front-file"]?.click()}
                  >
                    {regStudentIdImages.front ? (
                      <>
                        <img src={regStudentIdImages.front.dataUrl} alt="Front of student ID preview" />
                        <span>Front of Student ID — ready</span>
                        <small>Tap to replace</small>
                      </>
                    ) : (
                      <>
                        <span className="student-id-front-icon">+</span>
                        <span>Front of Student ID</span>
                        <small>Choose a photo below or tap here to upload</small>
                      </>
                    )}
                  </button>
                  <div className="student-id-actions">
                    <button
                      type="button"
                      className="student-id-action"
                      disabled={processingIdImage || loading}
                      onClick={() => studentIdFileInputs.current["front-file"]?.click()}
                    >
                      Upload photo
                    </button>
                    <button
                      type="button"
                      className="student-id-action"
                      disabled={processingIdImage || loading}
                      onClick={() => studentIdFileInputs.current["front-camera"]?.click()}
                    >
                      Take photo
                    </button>
                  </div>
                  <div className="student-id-file-inputs">
                    <input
                      ref={(element) => { studentIdFileInputs.current["front-file"] = element; }}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={processingIdImage || loading}
                      onChange={(event) => {
                        handleStudentIdImage("front", event.target.files?.[0]);
                        event.target.value = "";
                      }}
                    />
                    <input
                      ref={(element) => { studentIdFileInputs.current["front-camera"] = element; }}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      disabled={processingIdImage || loading}
                      onChange={(event) => {
                        handleStudentIdImage("front", event.target.files?.[0]);
                        event.target.value = "";
                      }}
                    />
                  </div>
                  {studentIdImageErrors.front && (
                    <div className="student-id-image-error" role="alert">
                      <p>{studentIdImageErrors.front}</p>
                      <button
                        type="button"
                        disabled={processingIdImage || loading}
                        onClick={() => studentIdFileInputs.current["front-camera"]?.click()}
                      >
                        Retake photo
                      </button>
                    </div>
                  )}
                  {processingIdImage && <p className="student-id-upload-help">Scanning and preparing photo…</p>}
                  {regStudentIdScan && (
                    <p
                      className={`student-id-scan-status ${studentIdDetailsMatch ? "matched" : "mismatch"}`}
                      role={studentIdDetailsMatch ? "status" : "alert"}
                    >
                      {studentIdDetailsMatch
                        ? studentIdHasReadableDetails
                          ? "The name and LRN match the scanned ID."
                          : "Casinglot National High School ID recognized. Check or enter the name and LRN shown on the card; an administrator will validate the photo."
                        : "The entered name and LRN must match the scanned ID before you can sign up."}
                    </p>
                  )}
                </div>
                <div className="input-group">
                  <label className="input-label">Full Name *</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="e.g. Juan Dela Cruz"
                    value={regName}
                    onChange={(e) => { setRegName(e.target.value); setError(""); }}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">LRN (Learner Reference Number) *</label>
                  <input
                    className={`input ${error && regLRN.length !== 12 ? "input-error" : ""}`}
                    type="text"
                    inputMode="numeric"
                    placeholder="12-digit LRN"
                    maxLength={12}
                    value={regLRN}
                    onChange={(e) => {
                      setRegLRN(e.target.value.replace(/\D/g, "").slice(0, 12));
                      lrnCheckRequestId.current += 1;
                      setLrnCheckStatus("idle");
                      setLrnCheckMessage("");
                      setError("");
                    }}
                    onBlur={() => {
                      if (regLRN.length === 12) {
                        checkStudentLrnAvailability(regLRN);
                      }
                    }}
                  />
                  <p style={{ fontSize: 11, color: regLRN.length === 12 ? "#16a34a" : "#94a3b8", marginTop: 5, fontWeight: 600 }}>
                    {regLRN.length}/12 digits
                  </p>
                  {lrnCheckStatus !== "idle" && (
                    <p
                      role={lrnCheckStatus === "taken" || lrnCheckStatus === "error" ? "alert" : "status"}
                      style={{
                        fontSize: 11,
                        color: lrnCheckStatus === "available" ? "#16a34a" : lrnCheckStatus === "checking" ? "#64748b" : "#b91c1c",
                        marginTop: 5,
                        fontWeight: 600,
                      }}
                    >
                      {lrnCheckStatus === "checking" ? "Checking LRN…" : lrnCheckMessage}
                    </p>
                  )}
                </div>

                <div className="input-group">
                  <label className="input-label">Email Address *</label>
                  <input
                    className={`input ${error && !regEmail ? "input-error" : ""}`}
                    type="email"
                    placeholder="your@email.com"
                    value={regEmail}
                    onChange={(e) => { setRegEmail(e.target.value); setError(""); }}
                  />
                </div>

                {/* Age + Gender — side by side */}
                <div className="input-row" style={{ display: "flex", gap: 12 }}>
                  <div className="input-group" style={{ flex: 1 }}>
                    <label className="input-label">Age *</label>
                    <input
                      className="input"
                      type="number"
                      placeholder="e.g. 14"
                      min="10" max="25"
                      value={regAge}
                      onChange={(e) => { setRegAge(e.target.value); setError(""); }}
                    />
                  </div>
                  <div className="input-group" style={{ flex: 1 }}>
                    <label className="input-label">Gender *</label>
                    <select
                      className="input"
                      value={regSex}
                      onChange={(e) => { setRegSex(e.target.value); setError(""); }}
                    >
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                </div>

                {/* Grade + Section — side by side */}
                <div className="input-row" style={{ display: "flex", gap: 12 }}>
                  <div className="input-group" style={{ flex: 1 }}>
                    <label className="input-label">Grade Level *</label>
                    <select
                      className={`input ${!regGrade ? "placeholder-select" : ""}`}
                      value={regGrade}
                      onChange={(e) => { setRegGrade(e.target.value); setRegSection(""); setError(""); }}
                    >
                      <option value="" disabled hidden>Select grade</option>
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div className="input-group" style={{ flex: 1 }}>
                    <label className="input-label">Section *</label>
                    <select
                      className={`input ${!regSection ? "placeholder-select" : ""}`}
                      value={regSection}
                      onChange={(e) => { setRegSection(e.target.value); setError(""); }}
                      disabled={!regGrade}
                    >
                      <option value="" disabled hidden>
                        {!regGrade
                          ? "Select grade first"
                          : sectionsForGrade.length === 0
                          ? "No sections available"
                          : "Select section"}
                      </option>
                      {sectionsForGrade.map((s) => (
                        <option key={s.id} value={s.section}>{s.section}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="input-group">
                  <label className="input-label">Password * (strong password required)</label>
                  <div className="input-wrap">
                    <input
                      className={`input ${error && regPass.length < 6 && regPass ? "input-error" : ""}`}
                      type={showRegPass ? "text" : "password"}
                      placeholder="Choose a strong password"
                      value={regPass}
                      onChange={(e) => { setRegPass(e.target.value); setError(""); }}
                    />
                    <button
                      type="button"
                      className="show-pass-btn"
                      onClick={() => setShowRegPass(!showRegPass)}
                      aria-label={showRegPass ? "Hide passwords" : "Show passwords"}
                      aria-pressed={showRegPass}
                    >
                      {showRegPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {regPass && (
                    <div className="password-strength" aria-live="polite">
                      <div className="password-strength-header">
                        <span>Password strength</span>
                        <strong style={{ color: passwordStrength.color }}>{passwordStrength.label}</strong>
                      </div>
                      <div className="password-strength-bars">
                        {[1, 2, 3, 4, 5].map((bar) => (
                          <span key={bar} style={{ backgroundColor: bar <= passwordStrength.score ? passwordStrength.color : "#e2e8f0" }} />
                        ))}
                      </div>
                      <ul className="password-requirements">
                        <li className={passwordStrength.checks[0] ? "met" : ""}>8 or more characters</li>
                        <li className={passwordStrength.checks[1] ? "met" : ""}>Lowercase letter</li>
                        <li className={passwordStrength.checks[2] ? "met" : ""}>Uppercase letter</li>
                        <li className={passwordStrength.checks[3] ? "met" : ""}>Number</li>
                        <li className={passwordStrength.checks[4] ? "met" : ""}>Special character</li>
                      </ul>
                    </div>
                  )}
                </div>

                <div className="input-group">
                  <label className="input-label">Confirm Password *</label>
                  <div className="input-wrap">
                    <input
                      className={`input ${error && regPass !== regConfirm && regConfirm ? "input-error" : ""}`}
                      type={showRegPass ? "text" : "password"}
                      placeholder="Re-enter your password"
                      value={regConfirm}
                      onChange={(e) => { setRegConfirm(e.target.value); setError(""); }}
                    />
                  </div>
                </div>

                <RegistrationConsent
                  onChange={(accepted) => {
                    setRegAcceptedPolicies(accepted);
                    if (accepted) setError("");
                  }}
                />

                {error && (
                  <div className="login-error">
                    <span>⚠</span> {error}
                  </div>
                )}
                {success && (
                  <div className="login-success">
                    <span>✓</span> {success}
                  </div>
                )}

                <button
                  className={`login-btn ${loading ? "loading" : ""}`}
                  type="submit"
                  disabled={
                    loading ||
                    processingIdImage ||
                    lrnCheckStatus === "checking" ||
                    lrnCheckStatus === "taken" ||
                    !regStudentIdScan ||
                    !studentIdDetailsMatch ||
                    !regStudentIdImages.front ||
                    !regAcceptedPolicies
                  }
                >
                  {loading ? "Creating account…" : "Create Account"}
                </button>
                {!isRegisterFormComplete && (
                  <p style={{ fontSize: 12, color: "#94a3b8", textAlign: "center", marginTop: -6, marginBottom: 12, fontWeight: 600 }}>
                    Complete all required fields and accept both documents to continue
                  </p>
                )}
              </form>

              <button className="back-btn" type="button" onClick={() => navigate("/")}>
                ← Back to Home
              </button>
            </>
          ) : (
            <>
              <h2>Welcome back!</h2>
              <p className="login-sub">Sign in to continue — we're glad you're here</p>

              <p className="login-reassurance">Your privacy is always protected here</p>

              <form onSubmit={handleLogin} noValidate>
                <div className="input-group">
                  <label className="input-label">Email Address</label>
                  <input
                    className={`input ${error ? "input-error" : ""}`}
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(""); }}
                    autoComplete="username"
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">Password</label>
                  <div className="input-wrap">
                    <input
                      className={`input ${error ? "input-error" : ""}`}
                      type={showPass ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setError(""); }}
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="show-pass-btn"
                      onClick={() => setShowPass(!showPass)}
                      aria-label={showPass ? "Hide password" : "Show password"}
                      aria-pressed={showPass}
                    >
                      {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <label className="remember-device">
                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(event) => setRememberDevice(event.target.checked)}
                  />
                  <span>
                    <strong>Remember me</strong>
                  </span>
                </label>

                <div className="login-forgot-row">
                  <button type="button" onClick={() => { setError(""); setSuccess(""); setMode("forgot"); }}>
                    Forgot password?
                  </button>
                </div>

                {error && (
                  <div className="login-error">
                    <span>⚠</span> {error}
                  </div>
                )}
                {success && (
                  <div className="login-success">
                    <span>✓</span> {success}
                  </div>
                )}

                <button
                  className={`login-btn ${loading ? "loading" : ""}`}
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Signing in…" : "Login"}
                </button>
              </form>

              <button className="back-btn" type="button" onClick={() => navigate("/")}>
                ← Back to Home
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}