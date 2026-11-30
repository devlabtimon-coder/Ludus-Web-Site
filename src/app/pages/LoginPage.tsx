
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, AlertCircle, KeyRound } from "lucide-react";
import { useGoogleLogin } from '@react-oauth/google';
import { GOOGLE_LOGIN_ENABLED } from '../../config/google';
import { authService } from "../../services";
import { isAdminUser } from "../../services/authService";

import logoLudus from "../../assets/images/logo-full.png";
import logoLudusDice from "../../assets/images/logo-dice.png";

export function LoginPage() { 
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false); 

  // Confirmação do e-mail (conta antiga confirmada só pelo telefone).
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [info, setInfo] = useState("");
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("confirmar-email")) {
      setInfo("Confirme seu e-mail para continuar: entre de novo e digite o código que enviaremos.");
    }
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const sendCode = async (target: string) => {
    try {
      await authService.sendEmailCode(target);
      setInfo(`Enviamos um código de 6 dígitos para ${target}.`);
    } catch (err: any) {
      // 429: um código acabou de ser enviado.
      if (err?.response?.status !== 429) {
        setError(err?.response?.data?.error || "Não foi possível enviar o código. Tente reenviar.");
      }
    }
    setResendIn(30);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingEmail || loading) return;
    const cleanCode = code.replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      setError("Digite os 6 dígitos do código.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const response = await authService.confirmEmail(pendingEmail, cleanCode);
      if (!isAdminUser(response?.user) || !response?.token) {
        authService.logout();
        setError("Acesso restrito. Apenas administradores têm permissão para acessar este painel.");
        return;
      }
      authService.saveSession(response.token, response.user);
      navigate('/');
    } catch (err: any) {
      setError(err?.response?.data?.error || "Não foi possível confirmar o código.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const cleanedEmail = email.trim().toLowerCase();
    const cleanedPassword = password.trim();

    if (!cleanedEmail || !cleanedPassword) {
      setError("Preencha e-mail e senha.");
      setLoading(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanedEmail)) {
      setError("Digite um e-mail válido.");
      setLoading(false);
      return;
    }

    try {
      const response = await authService.login({
        email: cleanedEmail,
        senha: cleanedPassword,
      });

      if (!isAdminUser(response?.user) || !response?.token) {
        authService.logout();
        setError("Acesso restrito. Apenas administradores têm permissão para acessar este painel.");
        setLoading(false);
        return;
      }

      if (response.needsEmailVerification) {
        setPendingEmail(cleanedEmail);
        setCode("");
        setLoading(false);
        await sendCode(cleanedEmail);
        return;
      }

      authService.saveSession(response.token, response.user);
      
      setLoading(false);
      navigate('/');
    } catch (err: any) {
      const apiMessage = err?.response?.data?.message || err?.response?.data?.error;
      setError(apiMessage || "E-mail ou senha incorretos.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-white">
      <div className="relative hidden w-[42%] overflow-hidden bg-[#37379B] lg:flex items-center justify-center">
        <div className="absolute -right-36 -top-36 h-[340px] w-[340px] rounded-full bg-[#FBBC04]/35" />
        <div className="absolute -right-20 -top-20 h-[240px] w-[240px] rounded-full bg-[#FBBC04]/45" />
        <div className="absolute -bottom-44 -left-44 h-[420px] w-[420px] rounded-full bg-[#FC090D]/35" />
        <div className="absolute -bottom-24 -left-24 h-[300px] w-[300px] rounded-full bg-[#FC090D]/50" />
        <div className="absolute -right-28 top-10 h-[240px] w-[240px] rounded-full border-[3px] border-dashed border-white/15" />
        <div className="absolute -left-24 bottom-10 h-[240px] w-[240px] rounded-full border-[3px] border-dashed border-white/15" />
        
        <div className="relative z-10 flex flex-col items-center px-10">
          <img src={logoLudus} alt="Ludus" className="w-[380px] max-w-full drop-shadow-2xl" />
        </div>
      </div>

      <div className="relative flex w-full items-center justify-center overflow-hidden bg-[#f3f6ff] px-4 py-8 sm:px-6 lg:w-[58%] lg:px-10">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute right-[-100px] top-[-100px] h-[260px] w-[260px] rounded-full bg-[#31358B]/10 blur-3xl" />
          <div className="absolute bottom-[10%] right-[10%] h-[180px] w-[180px] rounded-full bg-[#FBBC04]/10 blur-3xl" />
          <div className="absolute left-[-80px] top-[30%] h-[220px] w-[220px] rounded-full bg-[#FC090D]/10 blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-md lg:max-w-lg">
          <div className="mb-6 flex justify-center lg:hidden">
            <img src={logoLudusDice} alt="Ludus" className="w-[180px] sm:w-[230px]" />
          </div>

          <div className="rounded-[28px] sm:rounded-[38px] border border-white/60 bg-white px-5 py-6 sm:px-7 sm:py-8 shadow-[0_-10px_50px_rgba(49,53,139,0.08)]">
            <div className="mb-6 sm:mb-8">
              <h1 className="text-[28px] sm:text-[36px] font-black leading-tight text-[#31358B]">
                Bem-vindo de volta!
              </h1>
              <p className="mt-2 sm:mt-3 text-[14px] sm:text-[15px] leading-relaxed text-[#666]">
                Entre com sua conta para acessar o sistema administrativo da Ludus.
              </p>
            </div>

            {pendingEmail ? (
              <form onSubmit={handleConfirm} className="space-y-4 sm:space-y-5">
                <div className="rounded-2xl bg-[#F7F8FF] px-4 py-3 text-sm text-[#31358B]">
                  <p className="font-bold">Confirme seu e-mail</p>
                  <p className="mt-1 text-[#555]">{info || `Enviamos um código de 6 dígitos para ${pendingEmail}.`} Confira também o spam.</p>
                </div>
                <div>
                  <label htmlFor="email-code" className="mb-1.5 sm:mb-2 block text-sm font-semibold text-[#535353]">Código</label>
                  <div className="flex items-center rounded-2xl border border-[#dfe3f2] bg-[#fafbff] px-4 transition-all focus-within:border-[#FBBC04] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#FBBC04]/20">
                    <KeyRound size={19} className="mr-3 text-[#7b8199] shrink-0" />
                    <input
                      id="email-code"
                      value={code}
                      onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="000000"
                      className="h-12 sm:h-14 w-full bg-transparent text-lg tracking-[0.4em] text-[#333] outline-none placeholder:text-[#c5c9d6]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-12 sm:h-14 w-full items-center justify-center rounded-2xl bg-[#31358B] text-[14px] sm:text-[15px] font-bold text-white shadow-lg shadow-[#31358B]/20 transition-all hover:bg-[#272b73] disabled:opacity-60"
                >
                  {loading ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Confirmar e entrar'}
                </button>
                <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-[#31358B]">
                  <button type="button" onClick={() => { setPendingEmail(null); setError(""); setInfo(""); }} className="hover:opacity-70">
                    Voltar
                  </button>
                  <button type="button" disabled={resendIn > 0} onClick={() => sendCode(pendingEmail)} className="hover:opacity-70 disabled:text-[#9ca3af]">
                    {resendIn > 0 ? `Reenviar em ${resendIn}s` : 'Reenviar código'}
                  </button>
                </div>
                {error && (
                  <div role="alert" className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-600">
                    <AlertCircle size={18} className="shrink-0" />
                    <span className="text-xs sm:text-sm font-medium leading-tight">{error}</span>
                  </div>
                )}
              </form>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              {info && (
                <div className="rounded-2xl bg-[#F7F8FF] px-4 py-3 text-xs sm:text-sm font-medium text-[#31358B]">{info}</div>
              )}
              <div>
                <label className="mb-1.5 sm:mb-2 block text-sm font-semibold text-[#535353]">E-mail</label>
                <div className="flex items-center rounded-2xl border border-[#dfe3f2] bg-[#fafbff] px-4 transition-all focus-within:border-[#FBBC04] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#FBBC04]/20">
                  <Mail size={19} className="mr-3 text-[#7b8199] shrink-0" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Seu e-mail"
                    className="h-12 sm:h-14 w-full bg-transparent text-sm sm:text-base text-[#333] outline-none placeholder:text-[#9ca3af]"
                  />
                </div>
              </div>
    
              <div>
                <label className="mb-1.5 sm:mb-2 block text-sm font-semibold text-[#535353]">Senha</label>
                <div className="flex items-center rounded-2xl border border-[#dfe3f2] bg-[#fafbff] px-4 transition-all focus-within:border-[#FBBC04] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#FBBC04]/20">
                  <Lock size={19} className="mr-3 text-[#7b8199] shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Sua senha"
                    className="h-12 sm:h-14 w-full bg-transparent text-sm sm:text-base text-[#333] outline-none placeholder:text-[#9ca3af]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[#7b8199] transition hover:text-[#31358B] shrink-0 pl-2"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')} 
                  className="text-xs sm:text-sm font-semibold text-[#31358B] transition hover:opacity-70"
                >
                  Esqueceu sua senha?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || isGoogleLoading}
                className="mt-2 flex h-12 sm:h-14 w-full items-center justify-center rounded-2xl bg-[#31358B] text-[14px] sm:text-[15px] font-bold text-white shadow-lg shadow-[#31358B]/20 transition-all hover:scale-[1.01] hover:bg-[#272b73] disabled:opacity-60"
              >
                {loading ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Entrar'}
              </button>

              {error && (
                <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-600">
                  <AlertCircle size={18} className="shrink-0" />
                  <span className="text-xs sm:text-sm font-medium leading-tight">{error}</span>
                </div>
              )}
            </form>
            )}

            {GOOGLE_LOGIN_ENABLED && !pendingEmail && (
              <GoogleLoginButton
                disabled={loading}
                onLoadingChange={setIsGoogleLoading}
                onError={setError}
                onSuccess={() => navigate('/')}
              />
            )}


          </div>
        </div>
      </div>
    </div>
  );
}

// Só existe quando VITE_GOOGLE_CLIENT_ID está definida: sem ela o script do Google lança erro e derruba o painel.
function GoogleLoginButton({
  disabled,
  onLoadingChange,
  onError,
  onSuccess,
}: {
  disabled: boolean;
  onLoadingChange: (loading: boolean) => void;
  onError: (message: string) => void;
  onSuccess: () => void;
}) {
  const [googleLoading, setGoogleLoading] = useState(false);

  const loginWithGoogle = useGoogleLogin({
    onSuccess: async (codeResponse) => {
      setGoogleLoading(true);
      onLoadingChange(true);
      onError("");

      try {
        const response = await authService.loginWithGoogle(codeResponse.access_token);

        if (!isAdminUser(response?.user) || !response?.token) {
          authService.logout();
          onError("Acesso restrito. Apenas administradores têm permissão para acessar este painel.");
          return;
        }

        authService.saveSession(response.token, response.user);

        onSuccess();
      } catch (err: any) {
        const apiMessage = err?.response?.data?.message || err?.response?.data?.error;
        onError(apiMessage || "Erro ao fazer login com o Google.");
      } finally {
        setGoogleLoading(false);
        onLoadingChange(false);
      }
    },
    onError: () => {
      onError("Falha ao comunicar com o Google.");
    }
  });

  return (
    <>
      <div className="my-5 sm:my-7 flex items-center gap-4">
        <div className="h-px flex-1 bg-[#e5e7eb]" />
        <span className="text-xs sm:text-sm text-[#9ca3af]">ou</span>
        <div className="h-px flex-1 bg-[#e5e7eb]" />
      </div>

      <button 
        type="button"
        onClick={() => loginWithGoogle()}
        disabled={googleLoading || disabled}
        className="flex h-12 sm:h-14 w-full items-center justify-center gap-3 rounded-2xl border border-[#dfe3f2] bg-white text-sm sm:text-base font-semibold text-[#31358B] transition-all hover:bg-[#f8faff] disabled:opacity-60"
      >
        {googleLoading ? (
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#31358B] border-t-transparent" />
        ) : (
          <>
            <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="h-5 w-5 shrink-0" />
            <span>Continuar com Google</span>
          </>
        )}
      </button>
    </>
  );
}
