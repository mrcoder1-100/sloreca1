const express = require("express");
const { list, create, update, remove } = require("../controllers/meetingsController");

const router = express.Router();

router.get("/", list);
router.post("/", create);
router.put("/:id", update);
router.delete("/:id", remove);

module.exports = router;
