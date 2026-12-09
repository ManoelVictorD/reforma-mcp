# ChatGPT (developer mode / conectores MCP)

O ChatGPT (modo desenvolvedor) conecta a servidores MCP por Streamable HTTP.
Suba o transporte HTTP deste projeto e aponte o conector para ele:

```bash
npm run start:http
# servidor em http://127.0.0.1:3000/mcp
```

URL do servidor MCP (Streamable HTTP):

```text
http://127.0.0.1:3000/mcp
```

Atenção: o transporte HTTP deste projeto escuta só em loopback
(`127.0.0.1`) por padrão e não tem autenticação — é para uso local ou
em rede confiável. Não exponha a porta na internet. Se precisar de
acesso remoto com autenticação, veja `docs/architecture.md` (evolução
documentada: OAuth 2.1 / bearer token por variável de ambiente).
