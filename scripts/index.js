const apiUrl = "http://localhost:3000/api/v1"


function mostrarMensagem(message, responseOk) {

    const resultado = document.getElementById("resultado")
    resultado.innerText = message
    resultado.className = "feedback " + (responseOk ? "feedback-success" : "feedback-error")
}


async function lerResposta(response) {

    const data = await response.json()

    mostrarMensagem(data.message, response.ok)

    await buscarEstoque()

    if (response.ok && (response.status === 200 || response.status === 201)) {
        await buscarTodos()
    }

    return data
}


async function criar() {

    const id = Number(document.getElementById("id").value)
    const produto = document.getElementById("produto").value.trim()
    const tipo = document.getElementById("tipo").value
    const quantidade = Number(document.getElementById("quantidade").value)
    const responsavel = document.getElementById("responsavel").value.trim()

    const response = await fetch(apiUrl + "/movimentacao", {
        method: "POST",
        headers: {"content-type": "application/json"},
        body: JSON.stringify({id, produto, tipo, quantidade, responsavel})
    })

    await lerResposta(response)
}


function renderizarMovimentacoes(movimentacoes) {

    const lista = document.getElementById("lista")
    lista.innerHTML = ""

    if (!movimentacoes.length) {
        lista.innerHTML = '<p class="empty-history">Nenhuma movimentação registrada.</p>'
        return
    }

    const tabela = document.createElement("table")
    tabela.className = "movement-table"

    tabela.innerHTML = `
        <thead>
            <tr>
                <th>ID</th>
                <th>Produto</th>
                <th>Tipo</th>
                <th>Quantidade</th>
                <th>Responsável</th>
            </tr>
        </thead>
        <tbody></tbody>
    `

    const corpo = tabela.querySelector("tbody")

    movimentacoes.forEach(item => {

        const linha = document.createElement("tr")
        const entrada = item.tipo === "E"

        linha.innerHTML = `
            <td data-label="ID">${item.id}</td>
            <td data-label="Produto"><strong>${item.produto}</strong></td>
            <td data-label="Tipo">
                <span class="movement-type ${entrada ? "type-entry" : "type-output"}">
                    ${entrada ? "Entrada" : "Saída"}
                </span>
            </td>
            <td data-label="Quantidade">${item.quantidade}</td>
            <td data-label="Responsável">${item.responsavel}</td>
        `

        corpo.appendChild(linha)
    })

    lista.appendChild(tabela)
}


async function buscarTodos() {

    const response = await fetch(apiUrl + "/movimentacao")
    const data = await response.json()

    renderizarMovimentacoes(data)
}


async function buscarId() {

    const id = Number(document.getElementById("id").value)
    const response = await fetch(apiUrl + "/movimentacao/" + id)
    const data = await response.json()

    if (!response.ok) {
        mostrarMensagem(data.message, false)
        renderizarMovimentacoes([])
        return
    }

    renderizarMovimentacoes([data])
}


async function alterar() {

    const id = Number(document.getElementById("id").value)
    const produto = document.getElementById("produto").value.trim()
    const tipo = document.getElementById("tipo").value
    const quantidade = Number(document.getElementById("quantidade").value)
    const responsavel = document.getElementById("responsavel").value.trim()

    const response = await fetch(apiUrl + "/movimentacao/" + id, {
        method: "PUT",
        headers: {"content-type": "application/json"},
        body: JSON.stringify({produto, tipo, quantidade, responsavel})
    })

    await lerResposta(response)
}


async function deletar() {

    const id = Number(document.getElementById("id").value)

    const response = await fetch(apiUrl + "/movimentacao/" + id, {
        method: "DELETE"
    })

    await lerResposta(response)
}


async function buscarEstoque() {

    const response = await fetch(apiUrl + "/estoque")
    const data = await response.json()
    const estoque = document.getElementById("estoque")

    estoque.innerHTML = ""

    if (!data.length) {
        estoque.innerHTML = '<p class="empty-stock">Nenhum produto movimentado.</p>'
        return
    }

    data.forEach(item => {

        const card = document.createElement("div")
        card.className = "stock-card"

        const nome = document.createElement("span")
        nome.className = "stock-name"
        nome.innerText = item.produto

        const saldo = document.createElement("strong")
        saldo.className = "stock-balance"
        saldo.innerText = item.saldo + " unidades"

        card.append(nome, saldo)
        estoque.appendChild(card)
    })
}


buscarEstoque()
buscarTodos()
