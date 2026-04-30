// utils/provision.ts

export interface ProvisionResponse {
    success: boolean;
    telephone: string;
    service_id?: number;
    amount: number;
    message: string;
    status?: number;
    error?: string;
    raw?: any;
  }
  const id = "eptc1250";
  const API_BASE_URL = "https://mr-elimis.serv00.net/mobile-api.php"; // Node proxy base
  
  /**
   * Provision data balance for a telephone number
   * @param telephone - User’s telephone number (e.g., "24041188")
   * @param amount - Amount in cents (e.g., 9500 = 95.00)
   * @param service_id - Data package ID
   */
  export const provisionData = async (
    telephone: string,
    amount: number,
    service_id: number
  ): Promise<ProvisionResponse> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/provision/ocs_pcrf`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ telephone,service_id, amount, id: id }),
      });
  
      const data = await res.json();
  
      if (!res.ok) {
        throw new Error(data?.error || "Provision request failed");
      }
  
      return data as ProvisionResponse;
    } catch (err: any) {
      console.error("Provision error:", err);
      return {
        success: false,
        telephone,
        amount,
        message: "Failed to provision data balance",
        error: err.message,
      };
    }
  };
  