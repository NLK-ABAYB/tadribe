import { expect, it } from 'vitest'
import { examStep } from './exams'

it('follows an exam from registration to result', () => {
  const exam = { exam_date: '2027-06-10', registration_deadline: '2027-03-01', registered_on: null, result: null }
  expect(examStep(exam, '2027-03-01')).toBe('inscrire')
  expect(examStep(exam, '2027-03-02')).toBe('en_retard')
  expect(examStep({ ...exam, registered_on: '2027-02-01' }, '2027-03-02')).toBe('inscrit')
  expect(examStep({ ...exam, registered_on: '2027-02-01' }, '2027-06-11')).toBe('resultat')
  expect(examStep({ ...exam, result: 'obtenu' }, '2027-06-11')).toBe('termine')
})
