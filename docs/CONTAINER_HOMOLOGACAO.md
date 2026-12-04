# Container de homologação do Blog CMS

O candidato roda o painel Angular e a API NestJS no mesmo endereço, na porta
3000, sem usuário root dentro da imagem. Isso mantém sessão, cookies e rotas
editoriais na mesma origem. A montagem é de homologação; a separação do blog
público para o Cloudflare Pages é uma etapa posterior.

```sh
docker build -t blog-cms:homologacao .
docker run --rm -p 127.0.0.1:3000:3000 blog-cms:homologacao
```

Sem banco, o processo deve responder `/api/health` e servir o Angular, mas
não habilita login ou publicação. Esse endpoint indica processo ativo, não
confirma banco ou sessão. Para provar o fluxo completo, use **um banco e
usuário exclusivos para homologação**, com as migrações revisadas e uma
conta editorial criada pelo operador. Não automatize migrations na inicialização.

Injete `DATABASE_URL`, `CMS_APP_ORIGIN` e `CMS_AUTH_HMAC_SECRET` pelo mecanismo
de segredos do ambiente. Não passe credenciais no build, em arquivos versionados
ou em argumentos de imagem. Use HTTPS no subdomínio de teste. O PostgreSQL
não precisa de uma porta externa.

Critério antes de ativar na VPS: build do container, confirmação de usuário
não root, health, navegação direta em `/login` e `/posts/:slug`, 404 real para
rota de API desconhecida e prova de login/rascunho/publicação com banco isolado.
Nada neste preparo altera o DNS, Blogspot, VPS ou banco existente.
