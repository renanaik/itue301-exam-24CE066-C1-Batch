import { services } from '../models.js'

export default function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType = 'standard', originHubId } = req.body ?? {}
  if (typeof destinationCity !== 'string' || !destinationCity.trim() ||
      !Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 30 ||
      !services.includes(serviceType) || typeof originHubId !== 'string' ||
      !/^[a-f\d]{24}$/i.test(originHubId)) {
    return res.status(400).json({
      success: false,
      message: 'Enter a valid origin hub, destination city, weight from 0.1 to 30 kg, and service type.',
    })
  }
  next()
}
