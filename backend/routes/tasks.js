const express = require("express");
const { list, create, update, addComment, remove } = require("../controllers/tasksController");

const router = express.Router();

router.get("/", list);
router.post("/", create);
router.put("/:id", update);
router.post("/:id/comments", addComment);
router.delete("/:id", remove);

module.exports = router;
