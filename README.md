# Sensi AI FF

Gerador inteligente de sensibilidade para Free Fire mobile. Fluxo de onboarding
com preferência de sensibilidade, estilo de jogo, inspiração em jogador famoso
e busca de aparelho (dezenas de marcas e modelos, incluindo busca livre por
texto). Ajuste manual completo com sliders de mira, campo dedicado de DPI e
tamanho dos botões (HUD), assistente inteligente por descrição de texto
(100% local, sem chave de API), compartilhamento por código e pesquisa de
satisfação.

## Rodar localmente

```bash
npm install
npm run dev
```

## Build de produção

```bash
npm run build
```

Os arquivos ficam em `dist/`.

## Rodar no Replit

1. Importe este ZIP em um novo Repl (Create Repl → Import from ZIP/GitHub).
2. Clique em **Run**. O `.replit` já está configurado para instalar as
   dependências e subir o servidor na porta pública do Replit
   automaticamente.
3. Quando o preview abrir, clique em **Open in new tab** (ou no ícone de
   link) para obter a URL pública do projeto.

> O assistente inteligente (ajuste por descrição de texto) funciona
> totalmente offline, por regras locais — não depende de nenhuma chave de
> API, então funciona imediatamente após o Run.

## Publicar na Vercel

1. Suba esta pasta para um repositório no GitHub (ou use `vercel` CLI direto na pasta).
2. Na Vercel, clique em **Add New Project** e importe o repositório.
3. Framework preset: **Vite** (detectado automaticamente).
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Clique em **Deploy**.

Ou via CLI:

```bash
npm install -g vercel
vercel
```
