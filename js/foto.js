/* Foto da entrega: abre a câmera, reduz a imagem e envia junto com a mensagem.
   A foto fica só na memória durante o envio (não é gravada no localStorage). */
const Foto = (function () {
   "use strict";

   const LADO_MAXIMO = 1000;   /* px do lado maior */
   const QUALIDADE = 0.75;     /* JPEG: 0 a 1 */

   function ehCelular() {
      return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
         (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform));
   }

   /* A câmera do navegador só funciona em https (ou localhost). */
   function temCamera() {
      return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext);
   }

   /* Desenha a fonte (imagem ou vídeo) num canvas reduzido e devolve um JPEG (Blob). */
   function paraJpeg(fonte, largura, altura) {
      return new Promise(function (ok, falha) {
         const maior = Math.max(largura, altura) || 1;
         const esc = Math.min(1, LADO_MAXIMO / maior);
         const canvas = document.createElement("canvas");
         canvas.width = Math.max(1, Math.round(largura * esc));
         canvas.height = Math.max(1, Math.round(altura * esc));
         const ctx = canvas.getContext("2d");
         ctx.fillStyle = "#FFFFFF";
         ctx.fillRect(0, 0, canvas.width, canvas.height);
         ctx.drawImage(fonte, 0, 0, canvas.width, canvas.height);
         canvas.toBlob(function (blob) {
            if (blob) ok(blob); else falha(new Error("Não foi possível gerar a imagem."));
         }, "image/jpeg", QUALIDADE);
      });
   }

   /* Foto escolhida da galeria/arquivos (alternativa quando a câmera não abre). */
   function preparar(arquivo) {
      return new Promise(function (ok, falha) {
         const url = URL.createObjectURL(arquivo);
         const img = new Image();
         img.onload = function () {
            paraJpeg(img, img.naturalWidth, img.naturalHeight).then(
               function (b) { URL.revokeObjectURL(url); ok(b); },
               function (e) { URL.revokeObjectURL(url); falha(e); }
            );
         };
         img.onerror = function () {
            URL.revokeObjectURL(url);
            falha(new Error("Não foi possível ler a foto."));
         };
         img.src = url;
      });
   }

   /* Abre a câmera traseira em tela cheia, com os botões Capturar e Cancelar.
      Devolve o JPEG. Rejeita com "cancelado" se o porteiro desistir
      ou com outro erro se a câmera não puder ser aberta. */
   function tirar() {
      return new Promise(function (ok, falha) {
         if (!temCamera()) { falha(new Error("sem-camera")); return; }

         navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" } },
            audio: false
         }).then(function (stream) {
            const tela = document.createElement("div");
            tela.className = "camera";
            tela.setAttribute("role", "dialog");
            tela.setAttribute("aria-label", "Câmera");

            const video = document.createElement("video");
            video.className = "camera__video";
            video.setAttribute("playsinline", "");
            video.muted = true;
            video.autoplay = true;
            video.srcObject = stream;

            const acoes = document.createElement("div");
            acoes.className = "camera__acoes";
            const btnCancelar = document.createElement("button");
            btnCancelar.type = "button";
            btnCancelar.className = "btn btn--secundario";
            btnCancelar.textContent = "Cancelar";
            const btnCapturar = document.createElement("button");
            btnCapturar.type = "button";
            btnCapturar.className = "btn btn--sucesso";
            btnCapturar.textContent = "Capturar";
            acoes.append(btnCancelar, btnCapturar);
            tela.append(video, acoes);

            function encerrar() {
               stream.getTracks().forEach(function (t) { t.stop(); });
               document.removeEventListener("keydown", aoTeclar);
               tela.remove();
            }
            function cancelar() { encerrar(); falha(new Error("cancelado")); }
            function aoTeclar(e) { if (e.key === "Escape") cancelar(); }

            btnCancelar.addEventListener("click", cancelar);
            btnCapturar.addEventListener("click", function () {
               if (!video.videoWidth) return;   /* vídeo ainda não carregou */
               btnCapturar.disabled = true;
               paraJpeg(video, video.videoWidth, video.videoHeight).then(
                  function (blob) { encerrar(); ok(blob); },
                  function (e) { encerrar(); falha(e); }
               );
            });

            document.addEventListener("keydown", aoTeclar);
            document.body.appendChild(tela);
            const p = video.play();
            if (p && p.catch) p.catch(function () { /* autoplay já cobre */ });
         }).catch(falha);
      });
   }

   function baixar(blob, nome) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = nome;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
   }

   /* Celular: abre o compartilhamento (escolha o WhatsApp e o contato) com a foto
      e a mensagem como legenda.
      Computador: baixa a foto e abre o WhatsApp no número do morador com o texto.
      Resultados: "compartilhado", "baixado" ou "cancelado". */
   function enviar(blob, nomeArquivo, texto, telefone) {
      const nome = String(nomeArquivo).replace(/\.jpe?g$/i, "") + ".jpg";
      const arquivo = (typeof File === "function") ? new File([blob], nome, { type: "image/jpeg" }) : null;

      function baixarEAbrir() {
         baixar(blob, nome);
         Whats.abrir(telefone, texto);
         return "baixado";
      }

      if (arquivo && ehCelular() && navigator.canShare && navigator.canShare({ files: [arquivo] })) {
         return navigator.share({ files: [arquivo], text: texto })
            .then(function () { return "compartilhado"; })
            .catch(function (e) { return (e && e.name === "AbortError") ? "cancelado" : baixarEAbrir(); });
      }
      return Promise.resolve(baixarEAbrir());
   }

   return { ehCelular, temCamera, preparar, tirar, enviar };
})();
