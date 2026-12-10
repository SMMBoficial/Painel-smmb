exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ erro: "Método não permitido" })
    };
  }

  const token = process.env.PAGBANK_TOKEN;

  if (!token) {
    return {
      statusCode: 500,
      body: JSON.stringify({ erro: "Token PagBank não configurado" })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const cliente = body.cliente || {};
    const valor = Number(body.valor);
    const nomeProduto = String(body.produto || "Pedido Painel SMMB");

    const cpf = String(cliente.cpf || "").replace(/\D/g, "");
    const telefone = String(cliente.telefone || "").replace(/\D/g, "");

    if (
      !Number.isFinite(valor) || valor <= 0 ||
      !cliente.nome || !cliente.email ||
      cpf.length !== 11 || telefone.length < 10
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          erro: "Informe nome, e-mail, CPF, telefone e valor válido."
        })
      };
    }

    const cents = Math.round(valor * 100);
    const payload = {
      customer: {
        name: cliente.nome,
        email: cliente.email,
        tax_id: cpf,
        phones: [{
          country: "55",
          area: telefone.slice(0, 2),
          number: telefone.slice(2),
          type: "MOBILE"
        }]
      },
      items: [{
        reference_id: "pedido-smmb",
        name: nomeProduto.slice(0, 100),
        quantity: 1,
        unit_amount: cents
      }],
      charges: [{
        reference_id: `pix-${Date.now()}`,
        description: "Pagamento Painel SMMB",
        amount: {
          value: cents,
          currency: "BRL"
        },
        payment_method: {
          type: "PIX",
          pix: {
            expiration_date: new Date(
              Date.now() + 30 * 60 * 1000
            ).toISOString()
          }
        }
      }]
    };

    const resposta = await fetch(
      "https://sandbox.api.pagseguro.com/orders",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      }
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
      return {
        statusCode: resposta.status,
        body: JSON.stringify({
          erro: "O PagBank não conseguiu criar a cobrança Pix.",
          detalhes: dados.error_messages || dados.message || "Verifique os dados enviados."
        })
      };
    }

    const cobranca = dados.charges?.[0];
    const pix = cobranca?.payment_method?.pix;

    return {
      statusCode: 200,
      body: JSON.stringify({
        pedidoId: dados.id,
        status: cobranca?.status,
        codigoPix: cobranca?.qr_code?.text || pix?.qr_code?.text || null,
        imagemPix: cobranca?.links?.find(
          link => link.rel === "QRCODE.PNG"
        )?.href || null
      })
    };

  } catch (erro) {
    return {
      statusCode: 500,
      body: JSON.stringify({ erro: "Erro ao processar a cobrança Pix." })
    };
  }
};
