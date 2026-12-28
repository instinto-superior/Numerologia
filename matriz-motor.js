(function () {
    const mapa = {
        A:1, J:1, S:1, B:2, K:2, T:2, C:3, L:3, U:3, Ç:3,
        D:4, M:4, V:4, E:5, N:5, W:5, F:6, O:6, X:6,
        G:7, P:7, Y:7, H:8, Q:8, Z:8, I:9, R:9
    };

    const reduzir = (n) => {
        let x = Number(n) || 0;
        while (x > 9) x = String(x).split("").reduce((a, b) => a + Number(b), 0);
        return x;
    };

    const topo = (base = []) => {
        const out = [];
        for (let i = 0; i < base.length - 1; i++) out.push(Number(`${base[i]}${base[i + 1]}`));
        return out;
    };

    const filtrar = (txt) => {
        if (typeof aplicarFiltroTexto === "function") return aplicarFiltroTexto(txt);
        if (typeof aplicarFiltroTextoMatriz === "function") return aplicarFiltroTextoMatriz(txt);
        return txt || "";
    };

    const banco = (chave, fallbackChave) =>
        window[chave] || (fallbackChave ? window[fallbackChave] : null) || {};

    function gerarCronogramaMestre(arcanosVida, dataISO) {
        if (!Array.isArray(arcanosVida) || !arcanosVida.length || !dataISO) return [];
        const [ano, mes, dia] = dataISO.split("-").map(Number);
        let atual = new Date(ano, (mes || 1) - 1, dia || 1);
        let idade = 0, idx = 0;
        const crono = [];
        while (idade < 100) {
            const ref = arcanosVida[idx % arcanosVida.length];
            const dur = parseInt(String(ref)[0], 10) || 1;
            const ini = new Date(atual);
            atual.setFullYear(atual.getFullYear() + dur);
            crono.push({
                idadeIni: idade,
                idadeFim: idade + dur,
                ini: ini.toLocaleDateString("pt-BR"),
                fim: atual.toLocaleDateString("pt-BR"),
                indiceArcano: idx % arcanosVida.length
            });
            idade += dur;
            idx++;
        }
        return crono;
    }

    function gerarSinteseFinal(v, p, s, d, bancoSintese = window.textosSintese || {}) {
        const pares = [
            [p === v, "pessoal_vida", "Sincronia Pessoal e Vida"],
            [s === v, "social_vida", "Sincronia Social e Vida"],
            [d === v, "destino_vida", "Sincronia Destino e Vida"],
            [p === s, "pessoal_social", "Sincronia Pessoal e Social"],
            [p === d, "pessoal_destino", "Sincronia Pessoal e Destino"],
            [s === d, "social_destino", "Sincronia Social e Destino"]
        ].filter(([ok]) => ok);

        const cards = pares.map(([, id, tit]) =>
            `<div class="card-integrado"><b>${tit}</b><div>${filtrar(bancoSintese[id] || "")}</div></div>`
        ).join("");

        return `<div class="blocoRelatorio">${cards}</div>`;
    }

    function montarSecaoMatriz(titulo, matriz, bancoTextos, introPir, bancoPot, introGeral, introReg, nome = "") {
        const reg = matriz[matriz.length - 1][0];
        const b = bancoTextos || banco(`textos${titulo[0]}${titulo.slice(1).toLowerCase()}`, `texto${titulo[0]}${titulo.slice(1).toLowerCase()}`);
        const pirHtml = typeof desenhar === "function" ? desenhar(matriz, titulo, false, nome) : "";
        return `
            <section class="page">
                <h2>MATRIZ ${titulo}</h2>
                <div>${filtrar(introPir || "")}</div>
                ${pirHtml}
                <div>${filtrar(introReg || "")}</div>
                <h3>Regente ${reg}</h3>
                <div>${filtrar(b[reg] || "")}</div>
            </section>`;
    }

    function extrairEspeciaisSincronizadas(mV, mP, mS, mD, crono, topoV) {
        const bases = [
            [mV, window.textosSeqEspVida, "VIDA"],
            [mP, window.textosSeqEspPessoal, "PESSOAL"],
            [mS, window.textosSeqEspSocial, "SOCIAL"],
            [mD, window.textosSeqEspDestino, "DESTINO"]
        ];
        let out = "";
        bases.forEach(([mat, b, nome]) => {
            if (!b) return;
            mat.forEach((linha, i) => {
                for (let j = 0; j < linha.length - 2; j++) {
                    const seq = `${linha[j]}${linha[j + 1]}${linha[j + 2]}`;
                    if (b[seq]) {
                        const base = crono[j + Math.floor(i / 2)] || crono[0] || { idadeIni: 0, ini: "" };
                        out += `<div class="card-integrado"><b>${nome} (${seq}) - ${base.ini}</b><div>${filtrar(b[seq])}</div></div>`;
                    }
                }
            });
        });
        return out;
    }

    function extrairNegativasSincronizadas(mV, mP, mS, mD, crono) {
        const bV = window.textosSeqNegVida || {}, bP = window.textosSeqNegPessoal || {};
        const bS = window.textosSeqNegSocial || {}, bD = window.textosSeqNegDestino || {};
        let out = "";
        mV.forEach((linha, i) => {
            let j = 0;
            while (j < linha.length) {
                const n = linha[j];
                let k = 1;
                while (j + k < linha.length && linha[j + k] === n) k++;
                if (k >= 3) {
                    const base = crono[j + Math.floor(i / 2)] || crono[0] || { idadeIni: 0, ini: "" };
                    out += `<div class="card-alerta-vulnerabilidade"><b>Bloqueio ${n}${n}${n} (${base.ini})</b>
                        <div>${filtrar(bV[mV[i][j]] || "")}</div>
                        <div>${filtrar(bP[mP[i][j]] || "")}</div>
                        <div>${filtrar(bS[mS[i][j]] || "")}</div>
                        <div>${filtrar(bD[mD[i][j]] || "")}</div>
                    </div>`;
                    j += k;
                } else j++;
            }
        });
        return out;
    }

    function extrairFinanceiroSincronizado(mV, mP, mS, mD, crono) {
        const bases = [
            [mV, window.textosSeqFinancVida, "VIDA"],
            [mP, window.textosSeqFinancPessoal, "PESSOAL"],
            [mS, window.textosSeqFinancSocial, "SOCIAL"],
            [mD, window.textosSeqFinancDestino, "DESTINO"]
        ];
        let out = "";
        bases.forEach(([mat, b, nome]) => {
            const txt = b?.["99/9"];
            if (!txt) return;
            for (let i = 0; i < mat.length - 1; i++) {
                for (let j = 0; j < mat[i].length - 1; j++) {
                    if (mat[i][j] === 9 && mat[i][j + 1] === 9 && mat[i + 1][j] === 9) {
                        const base = crono[j + Math.floor(i / 2)] || crono[0] || { idadeIni: 0, ini: "" };
                        out += `<div class="card-integrado"><b>Financeiro ${nome} (${base.ini})</b><div>${filtrar(txt)}</div></div>`;
                    }
                }
            }
        });
        return out;
    }

    function gerarLoopIntegrado(mV, mP, mS, mD, crono) {
        const tV = topo(mV[0] || []), tP = topo(mP[0] || []), tS = topo(mS[0] || []), tD = topo(mD[0] || []);
        const bV = banco("textosVida", "textoVida");
        const bP = banco("textosPessoal", "textoPessoal");
        const bS = banco("textosSocial", "textoSocial");
        const bD = banco("textosDestino", "textoDestino");
        return (crono || []).map((c) => {
            const v = tV[c.indiceArcano] ?? tV[tV.length - 1];
            const p = tP[c.indiceArcano] ?? tP[tP.length - 1];
            const s = tS[c.indiceArcano] ?? tS[tS.length - 1];
            const d = tD[c.indiceArcano] ?? tD[tD.length - 1];
            return `<div class="card-integrado">
                <h3>${c.idadeIni} a ${c.idadeFim} anos (${c.ini} - ${c.fim})</h3>
                <div>VIDA (${v}): ${filtrar(bV[v] || "")}</div>
                <div>PESSOAL (${p}): ${filtrar(bP[p] || "")}</div>
                <div>SOCIAL (${s}): ${filtrar(bS[s] || "")}</div>
                <div>DESTINO (${d}): ${filtrar(bD[d] || "")}</div>
            </div>`;
        }).join("");
    }

    Object.assign(window, {
        gerarCronogramaMestre,
        gerarSinteseFinal,
        montarSecaoMatriz,
        extrairEspeciaisSincronizadas,
        extrairNegativasSincronizadas,
        extrairFinanceiroSincronizado,
        gerarLoopIntegrado
    });
})();