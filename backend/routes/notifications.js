const express = require("express");
const { list, markRead } = require("../controllers/notificationsController");

const router = express.Router();

router.get("/", list);
router.put("/:id", markRead);

module.exports = router;
