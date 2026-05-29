const { bot, criador, extras, geminiApiKey } = CHATBOT_CONFIG;

function normalize(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function containsAny(text, keywords) {
  return keywords.some((k) => text.includes(k));
}

function formatLista(items) {
  return items.map((item) => `• ${item}`).join("\n");
}

function respostaLocal(mensagem) {
  const t = normalize(mensagem);

  if (
    containsAny(t, [
      "quem te criou",
      "quem criou",
      "nome do criador",
      "teu criador",
      "seu criador",
      "quem e o criador",
      "quem e teu criador",
    ])
  ) {
    return `Fui criado por ${criador.nomeCompleto}, também conhecido como ${criador.nomeCurto}.`;
  }

  if (
    containsAny(t, [
      "quando foste criado",
      "quando foi criado",
      "data de criacao",
      "data que foste criado",
      "quando nasceste tu",
      "quando existes",
    ]) &&
    !containsAny(t, ["nascimento", "nasceu", "nasceste"])
  ) {
    return `Fui criado em ${bot.dataCriacao}.`;
  }

  if (containsAny(t, ["como te chamas", "qual e o teu nome", "quem es tu", "o teu nome"])) {
    return `Chamo-me ${bot.nome}. Sou o assistente pessoal de ${criador.nomeCurto}.`;
  }

  if (containsAny(t, ["data de nascimento", "quando nasceu", "nasceu o criador", "nascimento"])) {
    return `O meu criador nasceu a ${criador.dataNascimento}.`;
  }

  if (containsAny(t, ["idade", "quantos anos", "anos tem"])) {
    return `${criador.nomeCurto} tem ${criador.idade} anos.`;
  }

  if (containsAny(t, ["telefone", "telemovel", "celular", "contacto", "numero"])) {
    return `O telefone de contacto é: ${criador.telefone}.`;
  }

  if (containsAny(t, ["email", "e-mail", "correio"])) {
    return criador.email
      ? `O e-mail de contacto é: ${criador.email}.`
      : "Não tenho e-mail registado na minha base de dados.";
  }

  if (containsAny(t, ["morada", "onde vive", "onde mora", "endereco", "reside"])) {
    return `Morada: ${criador.moradaCompleta}`;
  }

  if (containsAny(t, ["profissao", "trabalha", "ocupacao", "o que faz"])) {
    return `${criador.nomeCurto} é ${criador.profissao} do curso de ${criador.curso} na ${criador.universidade}.`;
  }

  if (containsAny(t, ["universidade", "escola", "faculdade", "ispt", "instituto"])) {
    return `Estuda no ${criador.universidade}, no curso de ${criador.curso}.`;
  }

  if (containsAny(t, ["hobby", "hobbies", "gosta de", "passatempo"])) {
    return `Os hobbies do criador incluem: ${criador.hobbies.join(", ")}.`;
  }

  if (containsAny(t, ["dados pessoais", "tudo sobre", "informacao completa", "informacoes do criador"])) {
    return `Dados do criador:

• Nome: ${criador.nomeCompleto}
• Data de nascimento: ${criador.dataNascimento}
• Idade: ${criador.idade} anos
• Telefone: ${criador.telefone}
• Morada: ${criador.moradaCompleta}
• Profissão: ${criador.profissao} (${criador.curso})
• Universidade: ${criador.universidade}
• Hobbies: ${criador.hobbies.join(", ")}

Data em que fui criado: ${bot.dataCriacao}.`;
  }

  if (containsAny(t, ["ola", "oi", "bom dia", "boa tarde", "boa noite", "hey"])) {
    return `Olá! Sou o ${bot.nome}, assistente de ${criador.nomeCurto}. Pergunte sobre o criador, a data em que fui criado, ou qualquer outro tema.`;
  }

  if (containsAny(t, ["ajuda", "help", "o que sabes", "o que podes"])) {
    return `Posso responder sobre:
• Quem me criou
• Data em que fui criado (${bot.dataCriacao})
• Dados pessoais do criador (idade, telefone, morada, profissão, etc.)

Experimente perguntar, por exemplo: "Qual é o telefone do criador?" ou "Dados pessoais do criador".`;
  }

  if (containsAny(t, ["factos", "curiosidades", "mais informacao"])) {
    return formatLista(extras.factos);
  }

  return null;
}

function buildGeminiContext() {
  return `
Você é ${bot.nome}, um assistente virtual amigável e profissional em português.

Dados obrigatórios (use sempre que perguntarem):
- Criador: ${criador.nomeCompleto}
- Data de criação do chatbot: ${bot.dataCriacao}
- Data de nascimento do criador: ${criador.dataNascimento}
- Idade: ${criador.idade} anos
- Telefone: ${criador.telefone}
- Morada: ${criador.moradaCompleta}
- Profissão: ${criador.profissao}, curso de ${criador.curso}
- Universidade: ${criador.universidade}
- Hobbies: ${criador.hobbies.join(", ")}

Factos extra: ${extras.factos.join(" ")}

Seja claro, educado e responda em português de Moçambique/Portugal.
`.trim();
}

async function askGemini(message) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: `${buildGeminiContext()}\n\nPergunta do utilizador: ${message}` }],
        },
      ],
    }),
  });

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error.message);
  }

  return data.candidates[0].content.parts[0].text;
}

function appendMessage(text, className) {
  const chatBox = document.getElementById("chat-box");
  const el = document.createElement("div");
  el.className = className;
  el.innerText = text;
  chatBox.appendChild(el);
  chatBox.scrollTop = chatBox.scrollHeight;
  return el;
}

function showTyping() {
  const el = appendMessage(`${bot.nome} está a escrever...`, "typing");
  return () => el.remove();
}

async function sendMessage() {
  const input = document.getElementById("user-input");
  const message = input.value.trim();
  if (!message) return;

  appendMessage(message, "user-message");
  input.value = "";

  const removeTyping = showTyping();

  try {
    const local = respostaLocal(message);
    if (local) {
      await delay(400);
      removeTyping();
      appendMessage(local, "bot-message");
      return;
    }

    if (!geminiApiKey) {
      removeTyping();
      appendMessage(
        `Não encontrei essa informação na minha base local. Experimente perguntar sobre o criador, a data de criação, telefone, morada ou profissão.\n\nExemplo: "Quem te criou?" ou "Dados pessoais do criador".`,
        "bot-message"
      );
      return;
    }

    const resposta = await askGemini(message);
    removeTyping();
    appendMessage(resposta, "bot-message");
  } catch (error) {
    removeTyping();
    console.error(error);
    appendMessage(
      "Ocorreu um erro ao ligar à IA. As perguntas sobre o criador funcionam na mesma — tente por exemplo: \"Quem te criou?\".",
      "bot-message"
    );
  }
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sendSuggestion(text) {
  document.getElementById("user-input").value = text;
  sendMessage();
}

document.getElementById("user-input").addEventListener("keypress", (event) => {
  if (event.key === "Enter") sendMessage();
});

// Expor para onclick no HTML
window.sendMessage = sendMessage;
window.sendSuggestion = sendSuggestion;
