const mongoose = require("mongoose");

const contactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String, // ✅ mieux que Number pour les numéros
      required: true,
    },

    // ✅ AJOUTE CES 2 CHAMPS
    profile_img: {
      type: String,
      default: null,
    },
    cloudinary_id: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Contact", contactSchema);