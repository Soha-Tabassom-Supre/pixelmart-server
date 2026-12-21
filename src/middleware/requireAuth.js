import { fromNodeHeaders } from "better-auth/node";
export const createRequireAuth=(auth)=>
{
    return async(req,res,next)=>
    {
        try{
           const session = await auth.api.getSession({
             headers: fromNodeHeaders(req.headers),
           });

           if (!session) {
             return res.status(401).json({
               message: "Authentication required",
             });
           }
           if (session.user.accountStatus !== "active") {
             return res.status(403).json({
               message: "Your account is blocked.",
             });
           }
             req.user = session.user;
             req.authSession = session.session;
           
             next();
        }
        catch(error)
        {
          next(error);
        }
    }
}