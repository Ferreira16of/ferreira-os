# Ferreira OS — um PC de verdade dentro do navegador

Desktop com **Linux x86 real** (Debian via CheerpX/WebVM) rodando na aba.
Sem servidor, sem instalar nada, sem conta, custo R$ 0. Quem processa é o
computador de quem abre a página.

De fábrica já vem: **Node, npm, npx**, Python 3, vim e as ferramentas
normais do Debian. O disco é gravável e fica salvo neste navegador:
programa instalado e arquivo criado **sobrevivem a recarregar a página**.

## Como abrir

O Linux na aba exige headers de isolamento de origem (COOP/COEP). Abrir o
`index.html` direto do disco **não** liga a máquina.

```bash
python3 serve.py
# abre http://localhost:8321
```

## Como publicar grátis

- **Vercel:** importa a pasta; o `vercel.json` já manda os headers certos.
- **GitHub Pages:** sobe os arquivos; o `coi-sw.js` (service worker) injeta
  os headers no navegador do visitante. Na primeira visita a página
  recarrega uma vez sozinha.

Nada aqui precisa de build. São arquivos estáticos.

## Persistência — instalou, ficou (neste navegador)

- O disco do Debian é um overlay gravável em **IndexedDB**
  (`IDBDevice` do CheerpX). Arquivos da casca (Arquivos/Bloco de notas)
  ficam em `localStorage`.
- Recarregar, fechar e reabrir o navegador: continua tudo lá.
- **Limites:** é por navegador e por aparelho — outro celular/PC não
  enxerga este disco. Limpar os dados do site apaga a máquina. O navegador
  impõe uma cota de armazenamento (geralmente centenas de MB a alguns GB,
  varia); disco cheio = erro de escrita dentro do Debian.
- **Reset de fábrica:** botão em *Sobre este PC* apaga o disco e volta a
  máquina ao estado original.

## Backup exportável (sem conta, sem custo)

Em *Sobre este PC*: **exportar backup** baixa um `.json` com a máquina
inteira (disco do Debian + arquivos da casca); **importar backup** restaura
esse arquivo em qualquer navegador/aparelho, substituindo a máquina atual.

- Tamanho: cresce com o que você instalar/criar (base64 infla ~33%).
  Backup de dezenas de MB é normal depois de instalar pacotes — no teste
  local, com o cache do disco, passou de 100 MB. É arquivo pra guardar,
  não pra mandar no WhatsApp.
- Privacidade: o arquivo é a tua máquina em texto — quem tiver o arquivo
  tem teus arquivos. Guarda como guarda senha. Nada é enviado pra lugar
  nenhum sem você clicar em exportar.

## Instalar programas Linux

- **Já instalado não precisa de rede:** Node/npm/npx, Python e o resto do
  Debian funcionam offline, depois que o disco baixou na primeira visita.
- **`apt install` pede rede, e a rede da máquina vem desligada.** O
  navegador não deixa a VM abrir socket direto; o caminho do WebVM é
  conectar via **Tailscale** (conta gratuita tua, exit node teu) — aí
  `sudo apt update && sudo apt install <pacote>` funciona e o programa
  fica salvo no disco. Sem Tailscale, `apt`/`npm install` de pacote novo
  **não** baixa nada. Isso é limite da tecnologia, não configuração.
  Pra virar root dentro da máquina: `su root` (senha da imagem: `password`).
- Programa de Windows (`.exe`/`.msi`) **não roda** aqui. Isto é Linux.

## Login futuro — arquitetura pronta, nada conectado

A camada de sincronização já está separada: `exportBackup()` /
`importBackup()` produzem e consomem um pacote único de estado. Pra virar
login um dia, sem reescrever a máquina:

1. **Supabase Auth** (grátis) pra conta e sessão.
2. **Supabase Storage** (grátis) guardando o pacote de backup por usuário,
   dividido em chunks (ex.: 8 MB) pra não estourar limite de upload e pra
   sincronizar só o que mudou.
3. **Conflito:** última escrita vence, com carimbo de data/hora e aviso
   quando outro aparelho salvou depois do teu último sync.
4. **Criptografia opcional** no cliente (chave derivada da senha) antes de
   subir — o servidor guarda só bytes cifrados.

Hoje **não** há conta, serviço externo nem chave: só o arquivo manual.

## Limites honestos

- Desempenho abaixo de um PC nativo: programa pesado e jogo 3D não são o
  alvo. Terminal, Python, vim, scripts: tranquilo. **Node/npm são os mais
  lentos pra acordar** (o motor traduz o binário na hora); a primeira
  chamada do `npm` pode demorar minutos numa máquina fraca, depois o
  cache ajuda.
- Primeira visita baixa pedaços do disco do Debian (cache depois).
- **Licença do CheerpX:** gratuito pra uso pessoal/exploração. Uso
  comercial (vender acesso, produto de empresa) exige licença da Leaning
  Technologies. A casca (este código) é tua; o motor, deles.
- Celular: a casca é responsiva e o terminal funciona, mas programa
  desktop em tela pequena é apertado. Desktop primeiro.

## Próximos passos sugeridos

1. Publicar (Vercel ou GitHub Pages) e testar no teu PC e celular.
2. Conectar Tailscale pra liberar `apt`/`npm install` dentro da máquina.
3. Se um dia quiser Windows de verdade: Oracle Cloud Always Free com
   desktop transmitido — outro projeto, com custo de licença no caminho.
4. Login + sync na nuvem pela arquitetura acima, quando fizer sentido.
