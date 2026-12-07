import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { normalizeSearchValue } from "../utils/search.js";

const QUICK_OPTIONS = [
  { label: "Ver productos", prompt: "¿Cómo encuentro productos?" },
  { label: "Mi carrito", prompt: "¿Cómo funciona el carrito?" },
  { label: "Pagos", prompt: "¿Cómo puedo pagar?" },
  { label: "Hablar con asesor", prompt: "Quiero contactar a un asesor" },
];

const WELCOME_MESSAGE = {
  id: "welcome",
  sender: "assistant",
  text: "¡Hola! Soy el asistente virtual de Devices Store. Puedo ayudarte con productos, compras, pagos y envíos. Elige un tema o escríbeme tu pregunta.",
};

function getAssistantReply(question) {
  const normalizedQuestion = normalizeSearchValue(question);

  if (
    ["asesor", "contacto", "whatsapp", "hablar con alguien"].some((term) =>
      normalizedQuestion.includes(term),
    )
  ) {
    return {
      text: "Puedes comunicarte con nuestro equipo por WhatsApp. Si tu consulta es sobre garantía o una devolución, incluye el número de tu pedido.",
      action: {
        href: "https://wa.me/573000000000?text=Hola%2C%20quiero%20comunicarme%20con%20Mi%20Tienda.",
        label: "Contactar por WhatsApp",
      },
    };
  }

  if (
    ["producto", "catalogo", "buscar", "disponible", "precio"].some((term) =>
      normalizedQuestion.includes(term),
    )
  ) {
    return {
      text: "En el catálogo puedes buscar productos por nombre, consultar sus precios y disponibilidad, y abrir cada producto para ver sus detalles.",
      action: { to: "/productos", label: "Ver catálogo" },
    };
  }

  if (
    ["carrito", "comprar", "cantidad", "agregar", "compra"].some((term) =>
      normalizedQuestion.includes(term),
    )
  ) {
    return {
      text: "Inicia sesión para agregar productos. Puedes elegir la cantidad en el catálogo o en el detalle; no se puede superar el stock disponible. El carrito se guarda por cuenta en este navegador.",
      action: { to: "/carrito", label: "Ir al carrito" },
    };
  }

  if (
    ["pago", "pagar", "mercado pago", "tarjeta", "medio de pago"].some((term) =>
      normalizedQuestion.includes(term),
    )
  ) {
    return {
      text: "El pago se inicia desde el resumen del carrito y se procesa en Mercado Pago. Los medios disponibles dependen de la configuración de la tienda; no compartas datos de pago por este chat.",
      action: { to: "/carrito", label: "Ir al carrito" },
    };
  }

  if (
    ["envio", "entrega", "domicilio", "despacho"].some((term) =>
      normalizedQuestion.includes(term),
    )
  ) {
    return {
      text: "El resumen del carrito indica envío gratis. Para confirmar detalles de entrega de tu pedido, comunícate con nuestro equipo.",
      action: {
        href: "https://wa.me/573000000000?text=Hola%2C%20quiero%20consultar%20sobre%20un%20env%C3%ADo.",
        label: "Consultar por WhatsApp",
      },
    };
  }

  if (
    ["iniciar sesion", "login", "cuenta", "registro", "registrarme", "contrasena"].some(
      (term) => normalizedQuestion.includes(term),
    )
  ) {
    return {
      text: "Inicia sesión para acceder a tu cuenta y comprar. Si todavía no tienes una, puedes crearla desde la pantalla de acceso.",
      action: { to: "/login", label: "Iniciar sesión" },
    };
  }

  return {
    text: "Todavía no tengo una respuesta para esa consulta. Puedo orientarte sobre productos, carrito, pagos o envíos, o puedes contactar a nuestro equipo.",
    action: {
      href: "https://wa.me/573000000000?text=Hola%2C%20quiero%20comunicarme%20con%20Mi%20Tienda.",
      label: "Contactar por WhatsApp",
    },
  };
}

function ChatIcon({ isOpen }) {
  return isOpen ? (
    <svg
      aria-hidden="true"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="m18 6-12 12M6 6l12 12" />
    </svg>
  ) : (
    <svg
      aria-hidden="true"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2 1-4.5a7.5 7.5 0 1 1 16-5Z" />
      <path d="M8 11h.01M12 11h.01M16 11h.01" />
    </svg>
  );
}

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messageId = useRef(0);
  const inputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const replyTimerRef = useRef(null);

  useEffect(
    () => () => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, isTyping, messages]);

  function sendMessage(text) {
    const question = text.trim();
    if (!question || isTyping) return;

    messageId.current += 1;
    setMessages((current) => [
      ...current,
      { id: `user-${messageId.current}`, sender: "user", text: question },
    ]);
    setInput("");
    setIsTyping(true);

    replyTimerRef.current = window.setTimeout(() => {
      const reply = getAssistantReply(question);
      messageId.current += 1;
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${messageId.current}`,
          sender: "assistant",
          text: reply.text,
          action: reply.action,
        },
      ]);
      setIsTyping(false);
      replyTimerRef.current = null;
    }, 550);
  }

  return (
    <>
      {isOpen ? (
        <section
          aria-labelledby="chatbot-title"
          aria-modal="false"
          className="fixed bottom-5 right-5 z-50 flex h-[min(42rem,calc(100dvh_-_2rem))] w-[calc(100vw_-_2rem)] flex-col overflow-hidden rounded-3xl border border-violet-300/20 bg-[#101019] shadow-2xl shadow-black/60 sm:w-96"
          role="dialog"
        >
          <header className="flex items-center justify-between gap-4 border-b border-white/10 bg-gradient-to-r from-violet-500/15 to-transparent px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-violet-400/15 text-violet-200">
                <ChatIcon isOpen={false} />
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-bold text-white" id="chatbot-title">
                  Asistente virtual
                </h2>
                <p className="mt-0.5 text-xs text-emerald-300">
                  Disponible para ayudarte
                </p>
              </div>
            </div>
            <button
              aria-label="Cerrar chat"
              className="grid size-9 shrink-0 place-items-center rounded-xl text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
              onClick={() => setIsOpen(false)}
              type="button"
            >
              <ChatIcon isOpen />
            </button>
          </header>

          <div
            aria-live="polite"
            aria-relevant="additions text"
            className="flex-1 space-y-4 overflow-y-auto px-4 py-5"
            role="log"
          >
            {messages.map((message) => {
              const isUser = message.sender === "user";
              return (
                <div
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  key={message.id}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                      isUser
                        ? "rounded-br-md bg-violet-500 text-white"
                        : "rounded-bl-md border border-white/[0.07] bg-white/[0.055] text-zinc-200"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{message.text}</p>
                    {message.action?.to && (
                      <Link
                        className="mt-2 inline-flex font-semibold text-violet-200 underline decoration-violet-300/40 underline-offset-4 hover:text-white"
                        onClick={() => setIsOpen(false)}
                        to={message.action.to}
                      >
                        {message.action.label}
                      </Link>
                    )}
                    {message.action?.href && (
                      <a
                        className="mt-2 inline-flex font-semibold text-violet-200 underline decoration-violet-300/40 underline-offset-4 hover:text-white"
                        href={message.action.href}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {message.action.label}
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
            {isTyping && (
              <div className="flex justify-start">
                <div
                  aria-label="El asistente está escribiendo"
                  className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-white/[0.07] bg-white/[0.055] px-4 py-3 text-sm text-zinc-400"
                  role="status"
                >
                  <span className="flex gap-1" aria-hidden="true">
                    <span className="size-1.5 animate-bounce rounded-full bg-violet-300 [animation-delay:-0.2s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-violet-300 [animation-delay:-0.1s]" />
                    <span className="size-1.5 animate-bounce rounded-full bg-violet-300" />
                  </span>
                  Escribiendo...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-white/10 bg-black/10 px-4 py-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              Preguntas frecuentes
            </p>
            <div className="mb-3 flex flex-wrap gap-2">
              {QUICK_OPTIONS.map((option) => (
                <button
                  className="rounded-full border border-violet-300/15 bg-violet-400/[0.07] px-3 py-1.5 text-xs font-medium text-violet-100 transition hover:border-violet-300/35 hover:bg-violet-400/15 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={isTyping}
                  key={option.label}
                  onClick={() => sendMessage(option.prompt)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </div>
            <form
              className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 focus-within:border-violet-300/40"
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage(input);
              }}
            >
              <label className="sr-only" htmlFor="chatbot-message">
                Escribe tu pregunta
              </label>
              <input
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-500"
                disabled={isTyping}
                id="chatbot-message"
                maxLength={500}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Escribe tu pregunta..."
                ref={inputRef}
                value={input}
              />
              <button
                aria-label="Enviar mensaje"
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-500 text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={!input.trim() || isTyping}
                type="submit"
              >
                <svg
                  aria-hidden="true"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                >
                  <path d="m22 2-7 20-4-9-9-4Z" />
                  <path d="M22 2 11 13" />
                </svg>
              </button>
            </form>
          </div>
        </section>
      ) : (
        <button
          aria-expanded={false}
          aria-label="Abrir chat de asistencia"
          className="fixed bottom-5 left-5 right-auto z-50 inline-flex min-h-14 items-center gap-2 rounded-full border border-blue-200/30 bg-blue-800 px-5 text-sm font-bold text-white shadow-xl shadow-blue-950/50 transition hover:-translate-y-0.5 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white max-[420px]:h-14 max-[420px]:w-14 max-[420px]:justify-center max-[420px]:px-0"
          onClick={() => setIsOpen(true)}
          type="button"
        >
          <ChatIcon isOpen={false} />
          <span className="max-[420px]:sr-only">Ayuda</span>
        </button>
      )}
    </>
  );
}
