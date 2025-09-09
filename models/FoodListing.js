const mongoose = require('mongoose');

const FoodListingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please add a description'],
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  foodType: {
    type: String,
    required: [true, 'Please specify food type'],
    enum: ['cooked', 'packaged', 'fresh', 'canned', 'other']
  },
  quantity: {
    type: Number,
    required: [true, 'Please specify quantity']
  },
  quantityUnit: {
    type: String,
    required: [true, 'Please specify quantity unit'],
    enum: ['kg', 'items', 'servings', 'boxes', 'packets']
  },
  expiryDate: {
    type: Date,
    required: [true, 'Please add expiry date']
  },
  pickupAddress: {
    type: String,
    required: [true, 'Please add pickup address']
  },
  pickupTime: {
    from: {
      type: Date,
      required: [true, 'Please add pickup start time']
    },
    to: {
      type: Date,
      required: [true, 'Please add pickup end time']
    }
  },
  images: {
    type: [String],
    default: []
  },
  status: {
    type: String,
    enum: ['available', 'reserved', 'completed', 'expired'],
    default: 'available'
  },
  donor: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  receiver: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field on save
FoodListingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('FoodListing', FoodListingSchema);