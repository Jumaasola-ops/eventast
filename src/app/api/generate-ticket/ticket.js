// Express router wrapper (ES module) — used only for tooling/tests inside Next app
import express from 'express'
import generateTicket from '../../../utils/generateTicket.js'

const router = express.Router()

router.post('/generate-ticket', async (req, res) => {
  try {
    const filePath = await generateTicket(req.body)

    res.json({
      success: true,
      message: 'Ticket generated',
      ticket_path: filePath,
    })
  } catch (err) {
    console.log(err)
    res.status(500).json({ success: false, error: err.message })
  }
})

export default router
