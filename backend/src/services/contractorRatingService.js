const repository =
    require("../repositories/contractorRatingRepository");


const createContractorRating = async (data) => {

    const {
        contractorId,
        projectId,
        rating
    } = data;


    const contractorExists =
        await repository.contractorExists(
            contractorId
        );

    if (!contractorExists) {

        throw new Error(
            "Contractor not found"
        );
    }


    const projectExists =
        await repository.projectExists(
            projectId
        );

    if (!projectExists) {

        throw new Error(
            "Project not found"
        );
    }


    const assigned =
        await repository.contractorAssignedToProject(
            contractorId,
            projectId
        );

    if (!assigned) {

        throw new Error(
            "Contractor is not assigned to this project"
        );
    }


    if (
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
    ) {

        throw new Error(
            "Rating must be an integer between 1 and 5"
        );
    }


    const existing =
        await repository.findExistingRating(
            contractorId,
            projectId
        );

    if (existing) {

        throw new Error(
            "This contractor has already been rated for this project"
        );
    }


    return repository.createContractorRating(
        data
    );
};


const getAllContractorRatings = async () => {

    return repository.findAllContractorRatings();
};


const getContractorRatingById = async (id) => {

    const rating =
        await repository.findContractorRatingById(
            id
        );


    if (!rating) {

        throw new Error(
            "Contractor rating not found"
        );
    }


    return rating;
};


const updateContractorRating = async (
    id,
    data
) => {

    const existing =
        await repository.findContractorRatingById(
            id
        );


    if (!existing) {

        throw new Error(
            "Contractor rating not found"
        );
    }


    const {
        contractorId,
        projectId,
        rating
    } = data;


    const contractorExists =
        await repository.contractorExists(
            contractorId
        );

    if (!contractorExists) {

        throw new Error(
            "Contractor not found"
        );
    }


    const projectExists =
        await repository.projectExists(
            projectId
        );

    if (!projectExists) {

        throw new Error(
            "Project not found"
        );
    }


    const assigned =
        await repository.contractorAssignedToProject(
            contractorId,
            projectId
        );

    if (!assigned) {

        throw new Error(
            "Contractor is not assigned to this project"
        );
    }


    if (
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
    ) {

        throw new Error(
            "Rating must be an integer between 1 and 5"
        );
    }


    const duplicate =
        await repository.findExistingRating(
            contractorId,
            projectId,
            id
        );


    if (duplicate) {

        throw new Error(
            "This contractor has already been rated for this project"
        );
    }


    return repository.updateContractorRating(
        id,
        data
    );
};


const deleteContractorRating = async (id) => {

    const existing =
        await repository.findContractorRatingById(
            id
        );


    if (!existing) {

        throw new Error(
            "Contractor rating not found"
        );
    }


    return repository.deleteContractorRating(
        id
    );
};


module.exports = {
    createContractorRating,
    getAllContractorRatings,
    getContractorRatingById,
    updateContractorRating,
    deleteContractorRating
};