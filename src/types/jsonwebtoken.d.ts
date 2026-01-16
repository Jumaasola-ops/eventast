declare module 'jsonwebtoken' {
  function sign(
    payload: any,
    secretOrPrivateKey: string,
    options?: any
  ): string;
  
  function verify(
    token: string,
    secretOrPublicKey: string,
    options?: any
  ): any;
  
  export { sign, verify };
}
