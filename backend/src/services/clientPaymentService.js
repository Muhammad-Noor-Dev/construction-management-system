const repository=require("../repositories/clientPaymentRepository");
const completion=require("./completionService");
const createClientPayment=async(data)=>{
 if(!data.invoiceReference) throw new Error("Invoice reference is required");
 return completion.recordClientPayment(data,data.recordedBy||null);
};
const getAllClientPayments=()=>repository.findAllClientPayments();
const getClientPaymentById=async(id)=>{const x=await repository.findClientPaymentById(id);if(!x)throw new Error("Client payment not found");return x};
const updateClientPayment=(id,data)=>repository.updateClientPayment(id,data);
const deleteClientPayment=(id)=>repository.deleteClientPayment(id);
module.exports={createClientPayment,getAllClientPayments,getClientPaymentById,updateClientPayment,deleteClientPayment};
