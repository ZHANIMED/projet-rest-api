const express = require("express");
const router = express.Router();
const Contact = require("../models/Contact");

const multer = require("multer");
const streamifier = require("streamifier");
const cloudinary = require("../middlewares/cloudinary");

// Multer en mémoire
const upload = multer({ storage: multer.memoryStorage() });

/* ================== HELPERS ================== */
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());

const uploadToCloudinary = (fileBuffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: "contacts" }, (error, uploaded) => {
      if (error) return reject(error);
      resolve(uploaded);
    });
    streamifier.createReadStream(fileBuffer).pipe(stream);
  });

/* ================== GET ALL ================== */
router.get("/get/all", async (req, res) => {
  try {
    const listcontact = await Contact.find().sort({ createdAt: -1 });
    return res.status(200).json({ listcontact });
  } catch (err) {
    return res.status(500).json({ msg: "Erreur serveur", error: err.message });
  }
});

/* ================== ADD ================== */
router.post("/add", upload.single("image"), async (req, res) => {
  try {
    let { name, email, phone } = req.body;

    name = String(name || "").trim();
    email = String(email || "").trim().toLowerCase();
    phone = String(phone || "").trim();

    if (!name || !email || !phone) {
      return res.status(400).json({ msg: "Merci de remplir tous les champs." });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ msg: "Email invalide." });
    }

    let profile_img = null;
    let cloudinary_id = null;

    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer);
      profile_img = result.secure_url;
      cloudinary_id = result.public_id;
    }

    const newContact = await Contact.create({
      name,
      email,
      phone,
      profile_img,
      cloudinary_id,
    });

    return res.status(201).json({ msg: "Contact ajouté", contact: newContact });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ msg: "Cet email existe déjà !" });
    }
    return res.status(500).json({ msg: "Erreur lors de l'ajout", error: err.message });
  }
});

/* ================== GET ONE ================== */
router.get("/:id", async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).json({ msg: "Contact introuvable" });

    return res.status(200).json({ contact });
  } catch (err) {
    return res.status(400).json({ msg: "ID invalide", error: err.message });
  }
});

/* ================== EDIT ================== */
router.put("/:id", upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params;
    let { name, email, phone } = req.body;

    const contact = await Contact.findById(id);
    if (!contact) return res.status(404).json({ msg: "Contact introuvable" });

    // Normaliser si fournis
    if (name !== undefined) name = String(name).trim();
    if (email !== undefined) email = String(email).trim().toLowerCase();
    if (phone !== undefined) phone = String(phone).trim();

    // ✅ Validations (évite champs vides)
    if (name !== undefined && !name) {
      return res.status(400).json({ msg: "Le nom est obligatoire." });
    }
    if (phone !== undefined && !phone) {
      return res.status(400).json({ msg: "Le téléphone est obligatoire." });
    }
    if (email !== undefined) {
      if (!email) return res.status(400).json({ msg: "Email invalide." });
      if (!isValidEmail(email)) return res.status(400).json({ msg: "Email invalide." });

      // ✅ email unique (évite conflit avec autre contact)
      const exists = await Contact.findOne({ email, _id: { $ne: contact._id } });
      if (exists) return res.status(409).json({ msg: "Cet email existe déjà !" });
    }

    // Appliquer les updates
    if (name !== undefined) contact.name = name;
    if (email !== undefined) contact.email = email;
    if (phone !== undefined) contact.phone = phone;

    // ✅ Nouvelle image
    if (req.file) {
      // supprimer l'ancienne de Cloudinary
      if (contact.cloudinary_id) {
        await cloudinary.uploader.destroy(contact.cloudinary_id);
      }

      const result = await uploadToCloudinary(req.file.buffer);
      contact.profile_img = result.secure_url;
      contact.cloudinary_id = result.public_id;
    }

    await contact.save();

    return res.status(200).json({ msg: "Contact modifié", contact });
  } catch (err) {
    console.error("EDIT ERROR:", err);

    if (err.code === 11000) {
      return res.status(409).json({ msg: "Cet email existe déjà !" });
    }

    return res.status(500).json({ msg: "Erreur modification", error: err.message });
  }
});

/* ================== DELETE ================== */
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Contact.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ msg: "Contact introuvable" });

    if (deleted.cloudinary_id) {
      await cloudinary.uploader.destroy(deleted.cloudinary_id);
    }

    return res.status(200).json({ msg: "Contact supprimé" });
  } catch (err) {
    return res.status(500).json({ msg: "Erreur suppression", error: err.message });
  }
});

module.exports = router;