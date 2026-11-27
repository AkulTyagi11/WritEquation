import base64
from io import BytesIO
from fastapi import APIRouter, HTTPException
from PIL import Image
from apps.calculator.utils import analyze_image
from schema import ImageData

router = APIRouter()

@router.post("")
@router.post("/")
async def run(data: ImageData):
    try:
        raw_image = data.image.strip()
        if "," in raw_image:
            base64_data = raw_image.split(",", 1)[1]
        else:
            base64_data = raw_image

        try:
            image_data = base64.b64decode(base64_data)
            image_bytes = BytesIO(image_data)
            image = Image.open(image_bytes)
        except Exception as img_err:
            raise HTTPException(status_code=400, detail=f"Invalid image data: {str(img_err)}")

        # Composite transparent canvas strokes onto solid black background for optimal vision AI clarity
        if image.mode in ('RGBA', 'LA') or (image.mode == 'P' and 'transparency' in image.info):
            alpha = image.convert('RGBA').split()[-1]
            bg = Image.new('RGB', image.size, (0, 0, 0))
            bg.paste(image.convert('RGB'), mask=alpha)
            image = bg
        else:
            image = image.convert('RGB')

        responses = analyze_image(
            image,
            dict_of_vars=data.dict_of_vars or {},
            api_key=data.api_key
        )

        return {
            "message": "Image processed successfully",
            "data": responses,
            "status": "success"
        }

    except HTTPException:
        raise
    except ValueError as val_err:
        raise HTTPException(status_code=400, detail=str(val_err))
    except Exception as e:
        print(f"Error in route: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to analyze image: {str(e)}")
