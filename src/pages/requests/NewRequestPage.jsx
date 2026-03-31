import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { submitRequest } from '../../hooks/useRequests'
import WizardShell from './wizard/WizardShell'
import Step1Requestor    from './wizard/Step1Requestor'
import Step2EventDetails from './wizard/Step2EventDetails'
import Step3CoverageType from './wizard/Step3CoverageType'
import Step4Requirements from './wizard/Step4Requirements'

export default function NewRequestPage() {
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const [step, setStep]         = useState(1)
  const [formData, setFormData] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const next = () => setStep(s => s + 1)
  const back = () => setStep(s => s - 1)

  const handleSubmit = async () => {
    setSubmitting(true)
    setSubmitError('')
    try {
      await submitRequest({
        ...formData,
        requestorId: currentUser.uid,
      })
      navigate('/dashboard')
    } catch (err) {
      setSubmitError('Submission failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      {submitError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 max-w-2xl mx-auto">
          {submitError}
        </div>
      )}
      <WizardShell step={step}>
        {step === 1 && <Step1Requestor data={formData} setData={setFormData} onNext={next} />}
        {step === 2 && <Step2EventDetails data={formData} setData={setFormData} onNext={next} onBack={back} />}
        {step === 3 && <Step3CoverageType data={formData} setData={setFormData} onNext={next} onBack={back} />}
        {step === 4 && (
          <Step4Requirements
            data={formData}
            setData={setFormData}
            onBack={back}
            onSubmit={handleSubmit}
            submitting={submitting}
          />
        )}
      </WizardShell>
    </div>
  )
}