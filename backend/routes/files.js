const express = require("express");
const multer = require("multer");
const path = require("path");
const { list, upload } = require("../controllers/filesController");

const router = express.Router();
const uploadDir = path.join(__dirname, "..", "uploads");
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/\\s+/g, "_")}`;
    cb(null, safeName);
  },
});
const uploader = multer({ storage });

router.get("/", list);
router.post("/upload", uploader.single("file"), upload);

module.exports = router;
