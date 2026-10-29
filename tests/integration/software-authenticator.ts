import {
  createHash,
  generateKeyPairSync,
  randomBytes,
  sign,
  type KeyObject,
} from "node:crypto";

/**
 * A passkey authenticator in software, so integration tests can register and
 * sign in with a passkey against the real Better Auth endpoints. It produces
 * genuine WebAuthn responses (ES256 keys, signed assertions, "none"
 * attestation), so the server's verification runs unchanged: nothing on the
 * server side is mocked.
 *
 * It answers whatever challenge, relying party and origin it is given, as a
 * browser would; the server is what must refuse a wrong one.
 */

type Credential = {
  id: Buffer;
  privateKey: KeyObject;
  userHandle: string;
  counter: number;
};

/** The parts of Better Auth's registration options this uses. */
type CreationOptions = {
  challenge: string;
  rp: { id?: string };
  user: { id: string };
};

/** The parts of Better Auth's authentication options this uses. */
type RequestOptions = {
  challenge: string;
  rpId?: string;
  allowCredentials?: { id: string }[];
};

// WebAuthn authenticator-data flags.
const USER_PRESENT = 0x01;
const USER_VERIFIED = 0x04;
const ATTESTED_CREDENTIAL = 0x40;

export class SoftwareAuthenticator {
  private readonly credentials: Credential[] = [];

  constructor(
    private readonly origin: string,
    /**
     * false acts like a security key used without its PIN or biometric. It
     * can change between ceremonies, as a key's PIN can be turned off.
     */
    public userVerification = true,
  ) {}

  /** Answers navigator.credentials.create(): a new passkey. */
  register(options: CreationOptions) {
    const rpId = options.rp.id ?? new URL(this.origin).hostname;
    const { privateKey, publicKey } = generateKeyPairSync("ec", {
      namedCurve: "P-256",
    });
    const credential: Credential = {
      id: randomBytes(16),
      privateKey,
      userHandle: options.user.id,
      counter: 0,
    };
    this.credentials.push(credential);

    const jwk = publicKey.export({ format: "jwk" });
    // COSE_Key for ES256: kty EC2, alg -7, curve P-256, x, y.
    const coseKey = cbor(
      new Map<number, CborValue>([
        [1, 2],
        [3, -7],
        [-1, 1],
        [-2, Buffer.from(jwk.x!, "base64url")],
        [-3, Buffer.from(jwk.y!, "base64url")],
      ]),
    );
    const idLength = Buffer.alloc(2);
    idLength.writeUInt16BE(credential.id.length);
    const authenticatorData = Buffer.concat([
      this.header(rpId, ATTESTED_CREDENTIAL, credential.counter),
      Buffer.alloc(16), // AAGUID: none, as for "none" attestation
      idLength,
      credential.id,
      coseKey,
    ]);
    const attestationObject = cbor(
      new Map<string, CborValue>([
        ["fmt", "none"],
        ["attStmt", new Map()],
        ["authData", authenticatorData],
      ]),
    );

    return {
      id: credential.id.toString("base64url"),
      rawId: credential.id.toString("base64url"),
      type: "public-key",
      authenticatorAttachment: "platform",
      clientExtensionResults: {},
      response: {
        clientDataJSON: this.clientData(
          "webauthn.create",
          options.challenge,
        ).toString("base64url"),
        attestationObject: attestationObject.toString("base64url"),
        transports: ["internal"],
      },
    };
  }

  /** Answers navigator.credentials.get(): a signed sign-in assertion. */
  authenticate(options: RequestOptions) {
    const allowed = options.allowCredentials?.map((c) => c.id);
    const credential = this.credentials.find(
      (c) => !allowed?.length || allowed.includes(c.id.toString("base64url")),
    );
    if (!credential) throw new Error("No passkey for this sign-in");
    credential.counter += 1;

    const rpId = options.rpId ?? new URL(this.origin).hostname;
    const authenticatorData = this.header(rpId, 0, credential.counter);
    const clientDataJSON = this.clientData("webauthn.get", options.challenge);
    const signature = sign(
      "sha256",
      Buffer.concat([
        authenticatorData,
        createHash("sha256").update(clientDataJSON).digest(),
      ]),
      credential.privateKey,
    );

    return {
      id: credential.id.toString("base64url"),
      rawId: credential.id.toString("base64url"),
      type: "public-key",
      authenticatorAttachment: "platform",
      clientExtensionResults: {},
      response: {
        clientDataJSON: clientDataJSON.toString("base64url"),
        authenticatorData: authenticatorData.toString("base64url"),
        signature: signature.toString("base64url"),
        userHandle: credential.userHandle,
      },
    };
  }

  private clientData(type: string, challenge: string) {
    return Buffer.from(
      JSON.stringify({
        type,
        challenge,
        origin: this.origin,
        crossOrigin: false,
      }),
    );
  }

  /** rpIdHash, flags and signature counter: the start of authenticator data. */
  private header(rpId: string, extraFlags: number, counter: number) {
    const flags =
      USER_PRESENT | (this.userVerification ? USER_VERIFIED : 0) | extraFlags;
    const signCount = Buffer.alloc(4);
    signCount.writeUInt32BE(counter);
    return Buffer.concat([
      createHash("sha256").update(rpId).digest(),
      Buffer.from([flags]),
      signCount,
    ]);
  }
}

type CborValue = number | string | Buffer | Map<number | string, CborValue>;

/** Just enough CBOR (RFC 8949) for WebAuthn: integers, strings, bytes, maps. */
function cbor(value: CborValue): Buffer {
  const head = (major: number, length: number) => {
    if (length < 24) return Buffer.from([(major << 5) | length]);
    if (length < 0x100) return Buffer.from([(major << 5) | 24, length]);
    const bytes = Buffer.alloc(3);
    bytes[0] = (major << 5) | 25;
    bytes.writeUInt16BE(length, 1);
    return bytes;
  };
  if (typeof value === "number") {
    return value >= 0 ? head(0, value) : head(1, -1 - value);
  }
  if (typeof value === "string") {
    const bytes = Buffer.from(value, "utf8");
    return Buffer.concat([head(3, bytes.length), bytes]);
  }
  if (Buffer.isBuffer(value)) {
    return Buffer.concat([head(2, value.length), value]);
  }
  return Buffer.concat([
    head(5, value.size),
    ...[...value].flatMap(([key, item]) => [cbor(key), cbor(item)]),
  ]);
}
