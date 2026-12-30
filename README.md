# Portfólio — Paulo Henrique ツ

Site portfólio de Paulo Henrique, análise de dados em formação (SQL, Power BI, Python, Pandas, Excel avançado e Java), Feira de Santana - BA.

> Transformo operação em número — e número em decisão.

Projetos em destaque, cada um com imagem no card:

- Análise integrada Olist (Pandas, SQL, Power BI e Excel) — imagem real do dashboard Power BI
- Controle de estoque em Java com SQLite
- Oguro NetWatch: scanner, monitor e analisador da rede local em Python

## Parâmetros de segurança e código limpo

Regra permanente dos meus projetos (definida em 30/12/2026): revisar antes de publicar — nenhum segredo no frontend, entradas validadas, consultas parametrizadas, saída escapada contra XSS, permissão conferida em acesso por id (IDOR/BOLA), servidor sem chamar endereço arbitrário (SSRF), senha só com hash forte e salt, limite contra abuso de requisições, rotas administrativas sem exposição/enumeração e erro genérico para o usuário. Código limpo: nomes claros, funções pequenas com uma responsabilidade, erro explícito, testes das regras e refatoração sem mudar comportamento. Abaixo, o que se aplica **neste** projeto — sem afirmar proteção que ele não tem.

- **Aplica:** site estático, sem segredo/chave no frontend, sem formulário coletando dado, sem login, sem banco e sem servidor próprio para invadir; links só para perfis/projetos meus. Conteúdo é texto e imagem publicados por mim.
- **Não se aplica:** senha, SQL Injection, IDOR/BOLA, SSRF, upload, pagamento, rate limit e rota administrativa — não há aplicação dinâmica nem entrada de usuário sendo processada. Se um dia entrar formulário/backend, os parâmetros completos passam a valer antes de publicar.
- **Código limpo:** página única simples, projetos com link para o código e descrição honesta de nível de estudo, sem senioridade inventada.
