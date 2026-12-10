
exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Método não permitido" })
    };
  }

  const token = process.env.PAGBANK_TOKEN;

  if (!token) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Token PagBank não configurado" })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const valor = Number(body.valor);

    if (!Number.isFinite(valor) || valor <= 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Valor inválido" })
      };
    }

    const response = await fetch(
      "https://sandbox.api.pagseguro.com/orders",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          reference_id: `smmb-${Date.now()}`,
          items: [{
            reference_id: "pedido-smmb",
            name: "Pedido Painel SMMB",
            quantity: 1,
            unit_amount: Math.round(valor * 100)
          }],
          qr_codes: [{
            amount: {
              value: Math.round(valor * 100)
            },
            expiration_date: new Date(
              Date.now() + 30 * 60 * 1000
            ).toISOString()
          }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        statusCode: 502,
        body: JSON.stringify({
          error: "PagBank não criou a cobrança",
          details: data
        })
      };
    }

    const qr = data.qr_codes?.[0];

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: data.id,
        pix_copia_e_cola: qr?.text,
        qr_code_imagem: qr?.links?.find(
          link => link.media === "image/png"
        )?.href
      })
    };
  } catch (error) {
    console.error(error);
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Erro ao criar cobrança" })
    };
  }
};
