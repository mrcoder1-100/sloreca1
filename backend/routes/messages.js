const express = require("express");
const { list, create, addReaction } = require("../controllers/messagesController");

const router = express.Router();

router.get("/", list);
router.post("/", create);
router.post("/:id/reactions", addReaction);

module.exports = router;
