/* Temas: claro, escuro e silver.
   Carregado no <head> para aplicar o tema antes da página aparecer (sem "piscar").
   O claro é o padrão; a escolha fica salva neste aparelho. */
(function () {
   "use strict";
   var CHAVE = "lagunaHall:tema";
   var raiz = document.documentElement;

   var TEMAS = [
      { valor: "light",  nome: "Claro",  icone: "\u2600", cor: "#EEF2F7", sufixo: "" },
      { valor: "dark",   nome: "Escuro", icone: "\u263E", cor: "#0B0D10", sufixo: "-escuro" },
      { valor: "silver", nome: "Silver", icone: "\u25C6", cor: "#D8DCE1", sufixo: "-prata" }
   ];
   function achar(valor) {
      for (var i = 0; i < TEMAS.length; i++) if (TEMAS[i].valor === valor) return TEMAS[i];
      return TEMAS[0];
   }

   function lerTema() {
      try { return achar(localStorage.getItem(CHAVE)).valor; } catch (e) { return "light"; }
   }
   function guardarTema(t) {
      try { localStorage.setItem(CHAVE, t); } catch (e) { /* ignora */ }
   }

   function aplicar(valor) {
      var tema = achar(valor);
      raiz.setAttribute("data-tema", tema.valor);
      var meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) {
         meta = document.createElement("meta");
         meta.name = "theme-color";
         document.head.appendChild(meta);
      }
      meta.content = tema.cor;
   }
   aplicar(lerTema());

   /* Imagens: cada tema pode ter a sua versão, com o sufixo no nome do arquivo
      (ex.: logo.png -> logo-escuro.png no escuro e logo-prata.png no silver).
      Se a versão do tema não existir, volta para a original (data-sem-escuro). */
   var imagens = [];
   function coletarImagens() {
      imagens = Array.prototype.slice.call(document.querySelectorAll(".logo, .rodape img, .cena img, .escudo"));
      imagens.forEach(function (img) { img.setAttribute("data-claro", img.getAttribute("src")); });
   }
   function trocarImagens() {
      var sufixo = achar(raiz.getAttribute("data-tema")).sufixo;
      imagens.forEach(function (img) {
         var claro = img.getAttribute("data-claro");
         img.removeAttribute("data-sem-escuro");
         img.onerror = null;
         if (!sufixo) { img.setAttribute("src", claro); return; }
         img.onerror = function () {
            img.onerror = null;
            img.setAttribute("data-sem-escuro", "");
            img.setAttribute("src", claro);
         };
         img.setAttribute("src", claro.replace(/(\.[a-z0-9]+)$/i, sufixo + "$1"));
      });
      raiz.classList.add("logos-prontas");
   }

   function criarSeletor() {
      var grupo = document.createElement("div");
      grupo.className = "seletor-tema";
      grupo.setAttribute("role", "group");
      grupo.setAttribute("aria-label", "Tema do sistema");
      var botoes = TEMAS.map(function (t) {
         var b = document.createElement("button");
         b.type = "button";
         b.setAttribute("data-tema-valor", t.valor);
         b.setAttribute("aria-label", "Tema " + t.nome.toLowerCase());
         b.title = "Tema " + t.nome.toLowerCase();
         var icone = document.createElement("span");
         icone.className = "seletor-tema__icone";
         icone.setAttribute("aria-hidden", "true");
         icone.textContent = t.icone;
         var texto = document.createElement("span");
         texto.className = "seletor-tema__texto";
         texto.textContent = t.nome;
         b.append(icone, texto);
         b.addEventListener("click", function () {
            aplicar(t.valor);
            guardarTema(t.valor);
            trocarImagens();
            marcar();
         });
         grupo.appendChild(b);
         return b;
      });
      function marcar() {
         var atual = raiz.getAttribute("data-tema");
         botoes.forEach(function (b) {
            b.setAttribute("aria-pressed", String(b.getAttribute("data-tema-valor") === atual));
         });
      }
      marcar();
      return grupo;
   }

   function montar() {
      coletarImagens();
      trocarImagens();
      var seletor = criarSeletor();
      var sair = document.getElementById("btn-sair");
      if (sair && sair.parentNode) {
         /* Plantão: o seletor fica ao lado de "Sair" */
         var grupo = document.createElement("div");
         grupo.className = "operador__acoes";
         sair.parentNode.insertBefore(grupo, sair);
         grupo.append(seletor, sair);
      } else {
         /* Login: canto superior direito */
         seletor.classList.add("seletor-tema--fixo");
         document.body.appendChild(seletor);
      }
   }
   if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
   else montar();
})();
