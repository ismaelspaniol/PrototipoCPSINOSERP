import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  PlayCircle,
  ShieldCheck,
} from 'lucide-react';
import { ConsortiumCrest } from './ConsortiumCrest';

interface LoginScreenProps {
  onLoginSuccess: () => void;
  onOpenLgpd: () => void;
  onOpenTransparency: () => void;
}

const REGIONAL_CITIES = [
  'Novo Hamburgo',
  'São Leopoldo',
  'Campo Bom',
  'Estância Velha',
  'Dois Irmãos',
  'Ivoti',
  'Nova Hartz',
  'Morro Reuter',
  'Lindolfo Collor',
];

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  onOpenLgpd,
  onOpenTransparency,
}) => {
  const [step, setStep] = useState<'credentials' | 'otp'>('credentials');
  const [email, setEmail] = useState('carla.schneider@cpvales.rs.gov.br');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // 6-digit OTP state
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [resendSeconds, setResendSeconds] = useState(45);
  const [resendFeedback, setResendFeedback] = useState('');
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (step !== 'otp' || resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, resendSeconds]);

  useEffect(() => {
    if (step === 'otp') {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Informe um e-mail institucional válido.');
      return;
    }
    if (!password.trim() || password.length < 4) {
      setErrorMsg('Informe sua senha de acesso.');
      return;
    }
    setErrorMsg('');
    setResendSeconds(45);
    setResendFeedback('');
    setStep('otp');
  };

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...otp];
      next[index] = '';
      setOtp(next);
      return;
    }
    if (clean.length > 1) {
      const digits = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      digits.forEach((d, idx) => {
        next[idx] = d;
      });
      setOtp(next);
      const focusIdx = Math.min(digits.length, 5);
      otpRefs.current[focusIdx]?.focus();
      setErrorMsg('');
      return;
    }
    const next = [...otp];
    next[index] = clean;
    setOtp(next);
    setErrorMsg('');
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) {
      setErrorMsg('Preencha os 6 dígitos do código de verificação.');
      return;
    }
    setErrorMsg('');
    onLoginSuccess();
  };

  const handleAutoFillDemoCode = () => {
    setOtp(['4', '8', '2', '9', '1', '0']);
    setErrorMsg('');
    otpRefs.current[5]?.focus();
  };

  const handleResendCode = () => {
    setResendSeconds(45);
    setResendFeedback('Novo código enviado para o seu e-mail institucional.');
  };

  return (
    <main className="flex-1 bg-[#F8FAFC] hc:bg-black flex flex-col justify-between">
      <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-8 py-10 lg:py-16 flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Institutional Column */}
          <section className="lg:col-span-7 space-y-8">
            <div className="flex items-center gap-4">
              <div className="p-2.5 rounded-lg bg-white border border-slate-200 hc:bg-black hc:border-white">
                <ConsortiumCrest size="lg" variant="light" />
              </div>
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#C8102E] hc:text-yellow-400">
                  Consórcio Público Intermunicipal · Rio Grande do Sul · v1.1
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 hc:text-white text-balance mt-0.5">
                  CPVALES — Sistema de Gestão de Atas de Registro de Preços
                </h1>
              </div>
            </div>

            <p className="text-base text-slate-600 hc:text-zinc-200 leading-relaxed max-w-2xl">
              Ambiente oficial de gestão compartilhada do Sistema de Registro de Preços (SRP) para os
              municípios do <strong className="text-slate-900 hc:text-white">Vale do Sinos</strong> e do{' '}
              <strong className="text-slate-900 hc:text-white">Vale Germânico</strong>. Controle centralizado de
              vigências, saldos, reservas municipais, ordens de fornecimento e conformidade com a Lei nº
              14.133/2021.
            </p>

            {/* Clean unboxed institutional facts grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2 border-t border-slate-200 hc:border-white/50">
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 hc:text-yellow-400">
                  48
                </p>
                <p className="text-xs font-medium text-slate-600 hc:text-zinc-200 mt-1">
                  Atas vigentes integradas ao PNCP
                </p>
              </div>
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 hc:text-yellow-400">
                  9 entes
                </p>
                <p className="text-xs font-medium text-slate-600 hc:text-zinc-200 mt-1">
                  Municípios ativos em compras conjuntas
                </p>
              </div>
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 hc:text-yellow-400">
                  18,4%
                </p>
                <p className="text-xs font-medium text-slate-600 hc:text-zinc-200 mt-1">
                  Economia média estimada em 2026
                </p>
              </div>
            </div>

            {/* Participating municipalities unboxed list */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 hc:text-yellow-300">
                <Building2 className="w-4 h-4 text-slate-500 hc:text-yellow-400 shrink-0" />
                <span>Municípios consorciados atendidos na plataforma</span>
              </div>
              <p className="text-xs text-slate-500 hc:text-zinc-300 leading-relaxed">
                {REGIONAL_CITIES.join(' · ')}
              </p>
            </div>
          </section>

          {/* Right Institutional Login Card */}
          <section className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 shadow-sm hc:bg-zinc-950 hc:border-2 hc:border-white">
              {/* Card Header */}
              <div className="pb-5 border-b border-slate-100 hc:border-white/30">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-slate-900 hc:text-white">
                    {step === 'credentials'
                      ? 'Acesso ao Sistema SRP'
                      : 'Verificação em Duas Etapas'}
                  </h2>
                  <span className="text-xs font-mono text-slate-500 hc:text-yellow-300 tabular-nums">
                    {step === 'credentials' ? 'Etapa 1 de 2' : 'Etapa 2 de 2'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 hc:text-zinc-300 mt-1">
                  {step === 'credentials'
                    ? 'Utilize seu e-mail institucional cadastrado pelo Consórcio ou ente municipal.'
                    : `Digite o código de 6 dígitos enviado para ${email}`}
                </p>
              </div>

              {step === 'credentials' ? (
                <form onSubmit={handleCredentialsSubmit} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-semibold text-slate-700 hc:text-white mb-1.5"
                    >
                      E-mail institucional
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 hc:text-yellow-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="servidor@municipio.rs.gov.br"
                        autoComplete="username"
                        className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:border-[#C8102E] focus:outline-none hc:bg-black hc:text-white hc:border-white"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-semibold text-slate-700 hc:text-white"
                      >
                        Senha
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setErrorMsg(
                            'Para redefinição de senha institucional, contate a Diretoria de TI do CPVALES ou utilize o Modo Demo.'
                          )
                        }
                        className="text-xs text-slate-500 hover:text-slate-900 hover:underline hc:text-yellow-300"
                      >
                        Esqueci minha senha
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 hc:text-yellow-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Digite sua senha"
                        autoComplete="current-password"
                        className="w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:border-[#C8102E] focus:outline-none hc:bg-black hc:text-white hc:border-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 hc:text-yellow-300"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {errorMsg && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#C8102E] bg-red-50 border border-red-200 rounded-md px-3 py-2 hc:bg-black hc:text-yellow-300 hc:border-yellow-400"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-md bg-[#18181B] hover:bg-slate-800 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
                  >
                    <span>Continuar para verificação (2FA)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleOtpSubmit} className="mt-6 space-y-5" noValidate>
                  <div className="flex items-center justify-between text-xs text-slate-600 hc:text-zinc-200">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <KeyRound className="w-3.5 h-3.5 text-[#C8102E] hc:text-yellow-400" />
                      Código de 6 dígitos
                    </span>
                    <button
                      type="button"
                      onClick={handleAutoFillDemoCode}
                      className="font-medium text-[#C8102E] hover:underline hc:text-yellow-300"
                    >
                      Preencher código demo (482910)
                    </button>
                  </div>

                  <div
                    className="grid grid-cols-6 gap-2 sm:gap-2.5"
                    role="group"
                    aria-label="Código de verificação em 6 dígitos"
                  >
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        aria-label={`Dígito ${idx + 1} de 6`}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="h-12 text-center font-mono text-lg font-semibold tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:border-[#C8102E] focus:outline-none hc:bg-black hc:text-yellow-300 hc:border-white"
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setStep('credentials');
                        setErrorMsg('');
                      }}
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 hc:text-zinc-300 hc:hover:text-white"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Alterar e-mail</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={resendSeconds > 0}
                      className="text-slate-600 hover:text-slate-900 disabled:opacity-50 disabled:cursor-not-allowed font-mono tabular-nums hc:text-yellow-300"
                    >
                      {resendSeconds > 0
                        ? `Reenviar em ${resendSeconds}s`
                        : 'Reenviar código'}
                    </button>
                  </div>

                  {resendFeedback && (
                    <p className="text-xs text-emerald-700 hc:text-yellow-300">{resendFeedback}</p>
                  )}

                  {errorMsg && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#C8102E] bg-red-50 border border-red-200 rounded-md px-3 py-2 hc:bg-black hc:text-yellow-300 hc:border-yellow-400"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-md bg-[#C8102E] hover:bg-[#A50D26] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 hc:bg-yellow-400 hc:text-black hc:hover:bg-yellow-300"
                  >
                    <span>Validar código e entrar</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {/* Presentation Demo Mode Divider & Button */}
              <div className="mt-6 pt-5 border-t border-slate-200 hc:border-white/40 space-y-4">
                <button
                  type="button"
                  onClick={onLoginSuccess}
                  className="w-full py-2.5 px-4 rounded-md border border-[#C8102E]/40 bg-red-50/40 hover:bg-red-50 text-[#9F0F26] text-sm font-semibold transition-colors flex items-center justify-center gap-2 hc:bg-black hc:text-yellow-400 hc:border-yellow-400 hc:hover:bg-yellow-400 hc:hover:text-black"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  <span>Entrar direto (Modo Demo)</span>
                </button>

                {/* LGPD Privacy Notice */}
                <div className="pt-1 flex items-start gap-2.5 text-xs text-slate-500 hc:text-zinc-300 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-slate-400 hc:text-yellow-400 shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-slate-700 hc:text-white">Aviso de Privacidade (LGPD):</strong>{' '}
                    os acessos são auditados conforme a Lei nº 13.709/2018 para segurança das compras
                    públicas.{' '}
                    <button
                      type="button"
                      onClick={onOpenLgpd}
                      className="text-slate-700 font-medium underline underline-offset-2 hover:text-[#C8102E] hc:text-yellow-300"
                    >
                      Ver política e DPO
                    </button>
                    .
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Subtle institutional footer */}
      <footer className="border-t border-slate-200 bg-white hc:bg-black hc:border-white/50">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 hc:text-zinc-300">
          <span>
            CPVALES — Consórcio Público do Vale do Sinos e Vale Germânico (RS) · CNPJ 90.845.210/0001-44
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenTransparency}
              className="hover:text-slate-900 hover:underline hc:text-yellow-300"
            >
              Consulta Pública de Atas
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenLgpd}
              className="hover:text-slate-900 hover:underline hc:text-yellow-300"
            >
              Termo LGPD
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
};
