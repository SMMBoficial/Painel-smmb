exports.handler = async function () {
  const key = process.env.PROVEDORSMM_API_KEY;

  if (!key) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "API não configurada" })
    };
  }

  try {
    const response = await fetch(
      "https://provedorsmm.com/api/v2",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          key: key,
          action: "services"
        })
      }
    );

    const data = await response.json();

    return {
      statusCode: response.ok ? 200 : 502,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify(data)
    };
  } catch (error) {
    return {
      statusCode: 502,
      body: JSON.stringify({
        error: "Falha ao consultar fornecedor"
      })
    };
  }
};
