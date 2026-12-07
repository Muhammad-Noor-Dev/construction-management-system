const service=require("../services/completionService");
const ok=(res,data,message="Success")=>res.status(200).json({success:true,message,data});
const bad=(res,e)=>res.status(400).json({success:false,message:e.message});
const id=(v)=>{const x=Number(v);if(!Number.isInteger(x)||x<=0)throw new Error("Invalid ID");return x;};
exports.clientStatement=async(req,res)=>{try{return ok(res,await service.clientStatement(id(req.params.id)));}catch(e){return bad(res,e)}};
exports.contractorStatement=async(req,res)=>{try{return ok(res,await service.contractorStatement(id(req.params.id)));}catch(e){return bad(res,e)}};
exports.createInvoice=async(req,res)=>{try{return res.status(201).json({success:true,message:"Invoice created successfully",data:await service.createInvoice(req.body,req.user.userId)});}catch(e){return bad(res,e)}};
exports.recordClientPayment=async(req,res)=>{try{return res.status(201).json({success:true,message:"Client payment recorded successfully",data:await service.recordClientPayment(req.body,req.user.userId)});}catch(e){return bad(res,e)}};
exports.approveIssuance=async(req,res)=>{try{return ok(res,await service.approveIssuance(id(req.params.id),req.user.userId),"Issuance approved and stock deducted");}catch(e){return bad(res,e)}};
exports.rejectIssuance=async(req,res)=>{try{return ok(res,await service.rejectIssuance(id(req.params.id),req.user.userId,req.body.rejectionReason),"Issuance rejected");}catch(e){return bad(res,e)}};
exports.receiveMaterial=async(req,res)=>{try{return res.status(201).json({success:true,message:"Material received and stock updated",data:await service.receiveMaterial(req.body,req.user.userId)});}catch(e){return bad(res,e)}};
exports.damageMaterial=async(req,res)=>{try{return res.status(201).json({success:true,message:"Damage recorded and stock updated",data:await service.damageMaterial(req.body,req.user.userId)});}catch(e){return bad(res,e)}};
exports.lowStock=async(req,res)=>{try{return ok(res,await service.lowStock());}catch(e){return bad(res,e)}};
exports.dashboard=async(req,res)=>{try{return ok(res,await service.dashboard());}catch(e){return bad(res,e)}};
exports.siteConsumption=async(req,res)=>{try{return ok(res,await service.siteConsumption(id(req.params.id)));}catch(e){return bad(res,e)}};

exports.wasteMaterial=async(req,res)=>{try{return res.status(201).json({success:true,message:"Waste recorded and stock updated",data:await service.wasteMaterial(req.body,req.user.userId)});}catch(e){return bad(res,e)}};
