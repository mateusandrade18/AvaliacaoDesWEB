
import express from "express"
import cors from "cors"
import path from "node:path"
import {fileURLToPath} from "node:url"
import db from "./repository/index.js"

const app = express()

app.use(express.json())
app.use(cors())

const diretorioBack = path.dirname(fileURLToPath(import.meta.url))
const diretorioFront = path.resolve(diretorioBack, "..")

app.use(express.static(diretorioFront))

app.get("/", (req, res) => {
    res.sendFile(path.join(diretorioFront, "styles", "index.html"))
})


function calcularSaldo(produto, movimentacoes = db) {

    let saldo = 0

    movimentacoes.forEach(item => {

        if (item.produto === produto) {

            if (item.tipo === "E") {
                saldo += Number(item.quantidade)
            }

            if (item.tipo === "S") {
                saldo -= Number(item.quantidade)
            }
        }
    })

    return saldo
}


function estoqueConsistente(movimentacoes) {

    const saldos = new Map()

    for (const item of movimentacoes) {

        const saldoAtual = saldos.get(item.produto) || 0

        const saldoNovo = item.tipo === "E"
            ? saldoAtual + Number(item.quantidade)
            : saldoAtual - Number(item.quantidade)

        if (saldoNovo < 0) {
            return false
        }

        saldos.set(item.produto, saldoNovo)
    }

    return true
}


app.post("/api/v1/movimentacao", (req, res) => {

    const {id, produto, tipo, quantidade, responsavel} = req.body

    if (!id || !produto || !tipo || !quantidade || !responsavel) {
        res.status(400).send({message: "Preencha todos os campos"})
        return
    }

    if (tipo !== "E" && tipo !== "S") {
        res.status(400).send({message: "Tipo inválido"})
        return
    }

    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).send({message: "ID inválido"})
        return
    }

    if (!Number.isFinite(quantidade) || quantidade <= 0) {
        res.status(400).send({message: "Quantidade inválida"})
        return
    }

    const existente = db.find(item => item.id === id)

    if (existente) {
        res.status(400).send({message: "ID já cadastrado"})
        return
    }


    const movimentacoesDepois = [
        ...db,
        {id, produto, tipo, quantidade, responsavel}
    ]

    if (!estoqueConsistente(movimentacoesDepois)) {
        res.status(400).send({message: "Estoque insuficiente"})
        return
    }

    db.push({id, produto, tipo, quantidade, responsavel})

    res.status(201).send({
        message: "Movimentação cadastrada com sucesso"
    })
})



app.get("/api/v1/movimentacao", (req, res) => {

    res.status(200).send(db)

})



app.get("/api/v1/movimentacao/:id", (req, res) => {

    const id = Number(req.params.id)

    const movimentacao = db.find(item => item.id === id)

    if (!movimentacao) {
        res.status(404).send({message: "Movimentação não encontrada"})
        return
    }

    res.status(200).send(movimentacao)

})



app.get("/api/v1/estoque", (req, res) => {

    const estoque = []

    db.forEach(item => {

        const existente = estoque.find(
            p => p.produto === item.produto
        )

        if (!existente) {

            estoque.push({
                produto: item.produto,
                saldo: calcularSaldo(item.produto)
            })
        }
    })

    res.status(200).send(estoque)

})



app.put("/api/v1/movimentacao/:id", (req, res) => {

    const id = Number(req.params.id)

    const {produto, tipo, quantidade, responsavel} = req.body

    if (!produto || !tipo || !quantidade || !responsavel) {
        res.status(400).send({message: "Preencha todos os campos"})
        return
    }

    if ((tipo !== "E" && tipo !== "S") ||
        !Number.isFinite(quantidade) || quantidade <= 0) {

        res.status(400).send({message: "Tipo ou quantidade inválida"})
        return
    }

    const movimentacao = db.find(item => item.id === id)

    if (!movimentacao) {
        res.status(404).send({message: "Movimentação não encontrada"})
        return
    }

   
const movimentacoesDepois = db.map(item => {

        if (item.id === id) {
            return {id, produto, tipo, quantidade, responsavel}
        }

        return item
    })

    if (!estoqueConsistente(movimentacoesDepois)) {
        res.status(400).send({
            message: "Alteração deixaria o estoque negativo"
        })
        return
    }

    movimentacao.produto = produto
    movimentacao.tipo = tipo
    movimentacao.quantidade = quantidade
    movimentacao.responsavel = responsavel

    res.status(200).send({
        message: "Movimentação alterada com sucesso"
    })

})


app.delete("/api/v1/movimentacao/:id", (req, res) => {

    const id = Number(req.params.id)

    const indice = db.findIndex(item => item.id === id)

    if (indice === -1) {
        res.status(404).send({message: "Movimentação não encontrada"})
        return
    }

    const movimentacoesDepois = db.filter(item => item.id !== id)

    if (!estoqueConsistente(movimentacoesDepois)) {
        res.status(400).send({
            message: "Exclusão deixaria o estoque negativo"
        })
        return
    }

    db.splice(indice, 1)

    res.status(200).send({
        message: "Movimentação excluída com sucesso"
    })

})


app.listen(3000, () => {
    console.log("Servidor rodando na porta 3000")
})
