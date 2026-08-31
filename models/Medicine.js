const mongoose = require("mongoose");

const medicineSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    dosage: {
      type: String,
      required: true
    },

    frequency: {
      type: String,
      required: true
    },

    time: {
      type: String,
      required: true
    },

    startDate: {
      type: String
    },

    foodInstruction: {
      type: String,
      default: "No instruction"
    },

    reminder: {
      type: Boolean,
      default: true
    },

    status: {
      type: String,
      enum: ["Active", "Completed", "Paused"],
      default: "Active"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Medicine", medicineSchema);