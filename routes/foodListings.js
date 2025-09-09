const express = require('express');
const {
  getListings,
  getListing,
  createListing,
  updateListing,
  deleteListing,
  reserveListing,
  completeListing,
  cancelReservation,
  uploadListingImages
} = require('../controllers/foodListing');

const router = express.Router();

// Middleware for authentication
const { protect } = require('../middleware/auth');

// Routes for all listings
router
  .route('/')
  .get(getListings)
  .post(protect, createListing);

// Routes for specific listing
router
  .route('/:id')
  .get(getListing)
  .put(protect, updateListing)
  .delete(protect, deleteListing);

// Route for reserving a listing
router.route('/:id/reserve').put(protect, reserveListing);

// Route for completing a listing
router.route('/:id/complete').put(protect, completeListing);

// Route for cancelling a reservation
router.route('/:id/cancel').put(protect, cancelReservation);

// Route for uploading images
router.route('/:id/images').post(protect, uploadListingImages);

module.exports = router;