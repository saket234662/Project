const FoodListing = require('../models/FoodListing');
const User = require('../models/User');
const path = require('path');
const fs = require('fs');

// @desc    Create new food listing
// @route   POST /api/listings
// @access  Private (Donors only)
exports.createListing = async (req, res) => {
  try {
    // Add user to req.body
    req.body.donor = req.user.id;

    // Check if user is a donor
    if (req.user.userType !== 'donor') {
      return res.status(403).json({
        success: false,
        message: 'Only donors can create food listings'
      });
    }

    const listing = await FoodListing.create(req.body);

    res.status(201).json({
      success: true,
      data: listing
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get all food listings
// @route   GET /api/listings
// @access  Public
exports.getListings = async (req, res) => {
  try {
    // Copy req.query
    const reqQuery = { ...req.query };

    // Fields to exclude
    const removeFields = ['select', 'sort', 'page', 'limit'];

    // Loop over removeFields and delete them from reqQuery
    removeFields.forEach(param => delete reqQuery[param]);

    // Create query string
    let queryStr = JSON.stringify(reqQuery);

    // Create operators ($gt, $gte, etc)
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);

    // Finding resource
    let query = FoodListing.find(JSON.parse(queryStr)).populate({
      path: 'donor',
      select: 'firstName lastName'
    });

    // Select Fields
    if (req.query.select) {
      const fields = req.query.select.split(',').join(' ');
      query = query.select(fields);
    }

    // Sort
    if (req.query.sort) {
      const sortBy = req.query.sort.split(',').join(' ');
      query = query.sort(sortBy);
    } else {
      query = query.sort('-createdAt');
    }

    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await FoodListing.countDocuments(JSON.parse(queryStr));

    query = query.skip(startIndex).limit(limit);

    // Executing query
    const listings = await query;

    // Pagination result
    const pagination = {};

    if (endIndex < total) {
      pagination.next = {
        page: page + 1,
        limit
      };
    }

    if (startIndex > 0) {
      pagination.prev = {
        page: page - 1,
        limit
      };
    }

    res.status(200).json({
      success: true,
      count: listings.length,
      pagination,
      data: listings
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get single food listing
// @route   GET /api/listings/:id
// @access  Public
exports.getListing = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id).populate({
      path: 'donor',
      select: 'firstName lastName'
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    res.status(200).json({
      success: true,
      data: listing
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Update food listing
// @route   PUT /api/listings/:id
// @access  Private (Listing owner only)
exports.updateListing = async (req, res) => {
  try {
    let listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    // Make sure user is listing owner
    if (listing.donor.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to update this listing'
      });
    }

    listing = await FoodListing.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: listing
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Delete food listing
// @route   DELETE /api/listings/:id
// @access  Private (Listing owner only)
exports.deleteListing = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    // Make sure user is listing owner
    if (listing.donor.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to delete this listing'
      });
    }

    await listing.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Reserve food listing
// @route   PUT /api/listings/:id/reserve
// @access  Private (Receivers only)
exports.reserveListing = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    // Check if user is a receiver
    if (req.user.userType !== 'receiver') {
      return res.status(403).json({
        success: false,
        message: 'Only receivers can reserve food listings'
      });
    }

    // Check if listing is already reserved
    if (listing.status !== 'available') {
      return res.status(400).json({
        success: false,
        message: `Listing is already ${listing.status}`
      });
    }

    // Update listing status and receiver
    listing.status = 'reserved';
    listing.receiver = req.user.id;
    await listing.save();

    res.status(200).json({
      success: true,
      data: listing
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Complete food listing (mark as picked up)
// @route   PUT /api/listings/:id/complete
// @access  Private (Listing owner only)
exports.completeListing = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    // Make sure user is listing owner or receiver
    if (listing.donor.toString() !== req.user.id && listing.receiver.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to complete this listing'
      });
    }

    // Check if listing is reserved
    if (listing.status !== 'reserved') {
      return res.status(400).json({
        success: false,
        message: 'Listing must be reserved before it can be completed'
      });
    }

    // Update listing status
    listing.status = 'completed';
    listing.completedAt = Date.now();
    await listing.save();

    res.status(200).json({
      success: true,
      data: listing
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Cancel reservation
// @route   PUT /api/listings/:id/cancel
// @access  Private (Listing owner or reserver)
exports.cancelReservation = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    // Make sure user is listing owner or the one who reserved
    if (listing.donor.toString() !== req.user.id && listing.receiver.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to cancel this reservation'
      });
    }

    // Check if listing is reserved
    if (listing.status !== 'reserved') {
      return res.status(400).json({
        success: false,
        message: 'Listing must be reserved before it can be cancelled'
      });
    }

    // Update listing status
    listing.status = 'available';
    listing.receiver = null;
    listing.reservedAt = null;
    await listing.save();

    res.status(200).json({
      success: true,
      data: listing
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Upload food listing images
// @route   POST /api/listings/:id/images
// @access  Private (Listing owner only)
exports.uploadListingImages = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: 'Listing not found'
      });
    }

    // Make sure user is listing owner
    if (listing.donor.toString() !== req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to upload images for this listing'
      });
    }

    if (!req.files) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a file'
      });
    }

    const file = req.files.file;

    // Make sure the image is a photo
    if (!file.mimetype.startsWith('image')) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image file'
      });
    }

    // Check filesize
    if (file.size > process.env.MAX_FILE_UPLOAD || file.size > 1000000) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image less than 1MB'
      });
    }

    // Create custom filename
    file.name = `photo_${listing._id}_${Date.now()}${path.parse(file.name).ext}`;

    // Move file to upload path
    file.mv(`${process.env.FILE_UPLOAD_PATH}/listings/${file.name}`, async err => {
      if (err) {
        console.error(err);
        return res.status(500).json({
          success: false,
          message: 'Problem with file upload'
        });
      }

      // Add file to listing images array
      listing.images.push(file.name);
      await listing.save();

      res.status(200).json({
        success: true,
        data: file.name
      });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};