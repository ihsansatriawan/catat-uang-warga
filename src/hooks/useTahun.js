import { useSearchParams } from 'react-router-dom'
import { getAvailableYears, getDefaultYear } from '../data/tahun'

export function useTahun() {
  const [searchParams, setSearchParams] = useSearchParams()
  const param = Number(searchParams.get('tahun'))
  const tahun = getAvailableYears().includes(param) ? param : getDefaultYear()

  const setTahun = (next) => {
    const params = new URLSearchParams(searchParams)
    params.set('tahun', String(next))
    setSearchParams(params, { replace: true })
  }

  return [tahun, setTahun]
}
