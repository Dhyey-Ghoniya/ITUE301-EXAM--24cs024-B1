const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { cache, DOCTORS_CACHE_KEY } = require('../config/cache');

const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find({}).sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors, 60);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    next(err);
  }
};

const updateDoctor = async (req, res, next) => {
  try {
    const existingDoctor = await Doctor.findById(req.params.id);
    if (!existingDoctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    // A doctor can only update their own availability profile (admins can update any)
    if (req.user.role === 'doctor') {
      const currentUser = await User.findById(req.user.id);
      if (
        !currentUser ||
        currentUser.name.trim().toLowerCase() !== existingDoctor.name.trim().toLowerCase()
      ) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: you can only update your own availability',
        });
      }
    }

    const updates = {};
    if (typeof req.body.isAvailable === 'boolean') {
      updates.isAvailable = req.body.isAvailable;
    }
    if (req.body.consultationFee !== undefined) {
      updates.consultationFee = req.body.consultationFee;
    }
    if (req.body.specialization !== undefined) {
      updates.specialization = req.body.specialization;
    }

    const doctor = await Doctor.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    // Invalidate doctors cache so next GET returns MISS
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDoctors, updateDoctor };
