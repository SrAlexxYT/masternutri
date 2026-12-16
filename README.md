# Master Nutri — Etapa 21

## Como executar
1. Extraia o arquivo ZIP.
2. Abra a pasta `Master_Nutri` no VS Code.
3. Abra `index.html` no navegador ou use a extensão Live Server.

## Correções desta etapa
- Geladeira: restauradas as duas portas físicas com abertura 3D; reorganizado o interior em quatro níveis, com freezer superior maior e prateleiras dedicadas; reduzidos e limitados os ícones para não atravessarem os compartimentos.
- Micro-ondas: o prato agora é desenhado como um disco circular visto de cima e gira em torno do próprio centro; o pote permanece centralizado, na vertical e sem animação de rotação.
- Liquidificador: adicionado som de motor/rotação com ruído filtrado, respeitando o botão geral de som; depois de bater, o jogador escolhe servir em copo ou vasilha e o recipiente aparece como item na bancada.
- Batedeira: substituída a janela informativa por uma estação interativa; o jogador seleciona ingredientes da bancada e precisa mover o ponteiro em círculos dentro da tigela para completar o preparo; ao terminar, pode servir em copo ou vasilha e colocar o resultado na bancada.
- Pia: removido o forno da cena; a pia foi reposicionada no espaço liberado e alinhada à bancada, sem ficar atrás da batedeira ou da tábua.
- Despensa e geladeira: adicionados efeitos sonoros curtos de madeira ao abrir e fechar, condicionados ao botão geral de som.
- Mantida a estrutura original do jogo e as mecânicas já existentes de seleção de ingredientes, bancada e cálculo da cor da vitamina.

## Verificações realizadas
- `node --check js/main.js`: aprovado.
- Leitura/parsing estrutural do HTML: aprovado.
- Verificação estática dos seletores e ganchos das novas mecânicas: aprovada.
- A execução automatizada no Chromium não pôde ser concluída porque o ambiente bloqueou o endereço local e encerrou o processo gráfico. Portanto, não afirmo que todos os fluxos foram testados visualmente em navegador.

## Observações
- Os efeitos sonoros só tocam quando o botão geral de som está ativado e após interação do usuário com a página.
- O aquecimento demonstrativo do micro-ondas dura 8 segundos.
- Para bater a mistura na batedeira, mantenha o botão do mouse pressionado e faça círculos dentro da tigela até completar a barra.


## Atualizações da Etapa 21
- Bancada limitada a seis itens; contador compacto no formato `0/6` ao lado do nome MASTER NUTRI.
- Botão de lixeira posicionado à direita da faixa frontal; esvazia a bancada e devolve os ingredientes às suas origens (geladeira ou despensa), restaurando os botões de coleta.
- Removidas as descrições auxiliares da geladeira e da despensa.
- Micro-ondas agora permite selecionar um único alimento disponível na bancada, colocá-lo no aparelho e aquecê-lo individualmente. Recipientes/itens servidos em copos e vasilhas não são oferecidos como alimentos para aquecimento. O alimento aquecido permanece na bancada e recebe o indicador de aquecido.

## Verificações da Etapa 21
- `node --check js/main.js`: aprovado.
- Estrutura HTML e presença dos novos controles: verificação estática.
- Fluxos de interação foram revisados no código; não foi executado teste visual automatizado em navegador nesta etapa.
