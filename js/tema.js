/* Tema claro / escuro.
   Carregado no <head> para aplicar o tema antes da página aparecer (sem "piscar").
   O claro é o padrão; a escolha fica salva neste aparelho. */
(function () {
   "use strict";
   var CHAVE = "lagunaHall:tema";
   var raiz = document.documentElement;

   function lerTema() {
      try { return localStorage.getItem(CHAVE) === "dark" ? "dark" : "light"; } catch (e) { return "light"; }
   }
   function guardarTema(t) {
      try { localStorage.setItem(CHAVE, t); } catch (e) { /* ignora */ }
   }

   function aplicar(t) {
      raiz.setAttribute("data-tema", t);
      var meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) {
         meta = document.createElement("meta");
         meta.name = "theme-color";
         document.head.appendChild(meta);
      }
      meta.content = t === "dark" ? "#0B0D10" : "#EEF2F7";
   }
   aplicar(lerTema());

   /* Logos: no tema escuro usa a versão "<nome>-escuro.<ext>" (ex.: logo.png -> logo-escuro.png).
      Se a versão escura não existir, volta para a original sobre uma placa clara (data-sem-escuro). */
   var logos = [];
   function coletarLogos() {
      logos = Array.prototype.slice.call(document.querySelectorAll(".logo, .rodape img"));
      logos.forEach(function (img) { img.setAttribute("data-claro", img.getAttribute("src")); });
   }
   function trocarLogos() {
      var escuro = raiz.getAttribute("data-tema") === "dark";
      logos.forEach(function (img) {
         var claro = img.getAttribute("data-claro");
         img.removeAttribute("data-sem-escuro");
         img.onerror = null;
         if (!escuro) { img.setAttribute("src", claro); return; }
         img.onerror = function () {
            img.onerror = null;
            img.setAttribute("data-sem-escuro", "");
            img.setAttribute("src", claro);
         };
         img.setAttribute("src", claro.replace(/(\.[a-z0-9]+)$/i, "-escuro$1"));
      });
      raiz.classList.add("logos-prontas");
   }

   function criarBotao() {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn-tema";
      var icone = document.createElement("span");
      icone.className = "btn-tema__icone";
      icone.setAttribute("aria-hidden", "true");
      var texto = document.createElement("span");
      texto.className = "btn-tema__texto";
      b.append(icone, texto);

      function rotular() {
         var escuro = raiz.getAttribute("data-tema") === "dark";
         icone.textContent = escuro ? "\u2600" : "\u263E";
         texto.textContent = escuro ? "Tema claro" : "Tema escuro";
         b.setAttribute("aria-label", escuro ? "Mudar para o tema claro" : "Mudar para o tema escuro");
      }
      b.addEventListener("click", function () {
         var novo = raiz.getAttribute("data-tema") === "dark" ? "light" : "dark";
         aplicar(novo);
         guardarTema(novo);
         trocarLogos();
         rotular();
      });
      rotular();
      return b;
   }

   function montar() {
      coletarLogos();
      trocarLogos();
      var botao = criarBotao();
      var sair = document.getElementById("btn-sair");
      if (sair && sair.parentNode) {
         /* Plantão: o botão fica ao lado de "Sair" */
         var grupo = document.createElement("div");
         grupo.className = "operador__acoes";
         sair.parentNode.insertBefore(grupo, sair);
         grupo.append(botao, sair);
      } else {
         /* Login: canto superior direito */
         botao.classList.add("btn-tema--fixo");
         document.body.appendChild(botao);
      }
   }
   if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
   else montar();
})();
