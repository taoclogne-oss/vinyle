/* Seulement les pièces de ZXing utiles aux codes-barres de disques (EAN / UPC) : pas de QR code ni d'autres formats.
   Ce fichier est chargé à part, quand la caméra s'ouvre. */
import MultiFormatOneDReader from "@zxing/library/esm/core/oned/MultiFormatOneDReader";
import BinaryBitmap from "@zxing/library/esm/core/BinaryBitmap";
import HybridBinarizer from "@zxing/library/esm/core/common/HybridBinarizer";
import RGBLuminanceSource from "@zxing/library/esm/core/RGBLuminanceSource";
import DecodeHintType from "@zxing/library/esm/core/DecodeHintType";
import BarcodeFormat from "@zxing/library/esm/core/BarcodeFormat";

export const Z = {MultiFormatOneDReader, BinaryBitmap, HybridBinarizer, RGBLuminanceSource, DecodeHintType, BarcodeFormat};
